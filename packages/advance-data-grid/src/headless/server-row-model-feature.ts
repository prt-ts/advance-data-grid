import {
  assignTableAPIs,
  constructRow,
  makeObjectMap,
  tableMemo,
  type ColumnFiltersState,
  type Row,
  type RowData,
  type RowModel,
  type SortingState,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import type {
  CellChange,
  EditTransaction,
} from "@/headless/cell-editing-feature"
import type { EditDraftState } from "@/headless/edit-draft-feature"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"

/** What the Grid asks a Data Source for: a row range plus the current sort, filters and Quick Search. */
export interface DataGridRowsRequest {
  /** First row, inclusive. */
  startRow: number
  /** Last row, exclusive. */
  endRow: number
  sorting: SortingState
  /** Column filters as set in the grid; Condition Filters are `ConditionFilterModel`s. */
  columnFilters: ColumnFiltersState
  quickSearch: string
  /** Aborted when the request is no longer wanted (sort or filters changed, cache cleared). */
  signal: AbortSignal
}

export interface DataGridRowsResult<TData> {
  /** The rows from `startRow`; fewer than asked for means the end was reached. */
  rows: TData[]
  /** Total rows matching the request, when known. */
  rowCount?: number
}

export interface DataGridSaveRequest {
  /** In immediate Commit Mode one Edit Transaction; in batch the Draft's, in order. */
  transactions: EditTransaction[]
}

/** A cell the Data Source did not save, with the message to show on it. */
export interface DataGridSaveFailure {
  rowId: string
  columnId: string
  error: string
}

export interface DataGridSaveResult {
  /** Cells that were not saved; every other cell in the request was. */
  failures?: DataGridSaveFailure[]
}

/** Supplies rows for a Server Row Model. Keep it stable (module scope or `useMemo`): a new one clears the cache. */
export interface DataGridDataSource<TData> {
  getRows: (request: DataGridRowsRequest) => Promise<DataGridRowsResult<TData>>
  /** Saves Edit Transactions; a rejected promise fails every cell in them. */
  save?: (request: DataGridSaveRequest) => Promise<DataGridSaveResult>
}

/** Where a row of a Server Row Model is: loaded, on its way, or in a block that failed. */
export type DataGridServerRowState = "loaded" | "loading" | "failed"

export interface TableOptions_ServerRowModel<TData extends RowData> {
  /** Backs the Grid with a Server Row Model: rows load in blocks as the user scrolls. */
  dataSource?: DataGridDataSource<TData>
  /** Rows per block; 100 when omitted. */
  serverBlockSize?: number
}

export interface Table_ServerRowModel {
  getIsServerRowModel: () => boolean
  getServerBlockSize: () => number
  /** Rows to lay out: the total when known, else the loaded rows plus one block. */
  getServerRowCount: () => number
  /** Total rows when the Data Source has said, else undefined. */
  getServerTotalRowCount: () => number | undefined
  getServerRowState: (index: number) => DataGridServerRowState
  /** Requests the blocks covering rows `startRow` to `endRow` (exclusive) that aren't cached. */
  loadServerRows: (startRow: number, endRow: number) => void
  /** Requests the failed blocks again. */
  retryServerRows: () => void
  /** Clears the cache; the rows on screen load again. */
  refreshServerRows: () => void
  getServerEmptyReason: () => DataGridEmptyReason | null
  /** For `useSyncExternalStore`: called when a block arrives or fails. */
  subscribeServerRows: (listener: () => void) => () => void
  getServerRowsVersion: () => number
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    serverRowModelFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    serverRowModelFeature: TableOptions_ServerRowModel<TData>
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    serverRowModelFeature: Table_ServerRowModel
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyTable = Table<TableFeatures, RowData>
type AnyRow = Row<TableFeatures, RowData>

interface Block {
  state: "loading" | "loaded" | "failed"
  rows: AnyRow[]
  controller?: AbortController
}

interface ServerCache {
  key: string
  dataSource?: DataGridDataSource<RowData>
  blockSize: number
  generation: number
  blocks: Map<number, Block>
  total?: number
  /** End of the last full block loaded, when the total isn't known. */
  loadedEnd: number
  version: number
  listeners: Set<() => void>
}

type ServerTable = AnyTable & {
  options: TableOptions_ServerRowModel<RowData>
  atoms: Record<string, { get: () => unknown } | undefined>
}

const caches = new WeakMap<object, ServerCache>()

function cacheOf(table: AnyTable): ServerCache {
  let cache = caches.get(table)
  if (!cache) {
    cache = {
      key: "",
      blockSize: 100,
      generation: 0,
      blocks: new Map(),
      loadedEnd: 0,
      version: 0,
      listeners: new Set(),
    }
    caches.set(table, cache)
  }
  return cache
}

function requestState(table: ServerTable) {
  return {
    sorting: (table.atoms.sorting?.get() ?? []) as SortingState,
    columnFilters: (table.atoms.columnFilters?.get() ??
      []) as ColumnFiltersState,
    quickSearch: String(table.atoms.globalFilter?.get() ?? ""),
  }
}

function clearBlocks(cache: ServerCache) {
  for (const block of cache.blocks.values()) block.controller?.abort()
  cache.blocks.clear()
  cache.loadedEnd = 0
  cache.generation++
}

// Clears the cache when the request state, Data Source or block size changed.
function syncCache(table: ServerTable) {
  const cache = cacheOf(table)
  const dataSource = table.options.dataSource
  const blockSize = table.options.serverBlockSize ?? 100
  const key = JSON.stringify(requestState(table))
  if (
    cache.key === key &&
    cache.dataSource === dataSource &&
    cache.blockSize === blockSize
  ) {
    return cache
  }
  clearBlocks(cache)
  if (cache.dataSource !== dataSource) cache.total = undefined
  cache.key = key
  cache.dataSource = dataSource
  cache.blockSize = blockSize
  return cache
}

function notify(cache: ServerCache) {
  cache.version++
  for (const listener of cache.listeners) listener()
}

function rowCount(cache: ServerCache) {
  return cache.total ?? cache.loadedEnd + cache.blockSize
}

function loadBlock(table: ServerTable, cache: ServerCache, index: number) {
  const dataSource = cache.dataSource
  if (!dataSource) return
  const controller = new AbortController()
  const block: Block = { state: "loading", rows: [], controller }
  cache.blocks.set(index, block)
  const generation = cache.generation
  const startRow = index * cache.blockSize
  const endRow = startRow + cache.blockSize
  const current = () =>
    cache.generation === generation && cache.blocks.get(index) === block
  Promise.resolve()
    .then(() =>
      dataSource.getRows({
        startRow,
        endRow,
        ...requestState(table),
        signal: controller.signal,
      })
    )
    .then(
      (result) => {
        if (!current()) return
        block.state = "loaded"
        block.controller = undefined
        block.rows = result.rows.map((original, i) =>
          constructRow(
            table,
            table.getRowId(original, startRow + i),
            original,
            startRow + i,
            0
          )
        )
        if (result.rowCount !== undefined) cache.total = result.rowCount
        else if (result.rows.length < cache.blockSize) {
          cache.total = startRow + result.rows.length
        } else cache.loadedEnd = Math.max(cache.loadedEnd, endRow)
        notify(cache)
      },
      () => {
        if (!current()) return
        block.state = "failed"
        block.controller = undefined
        notify(cache)
      }
    )
}

/** Writes saved changes into the cached rows, by column id, without refetching. */
export function updateServerRows(anyTable: unknown, changes: CellChange[]) {
  if (!changes.length) return
  const table = anyTable as ServerTable
  const cache = cacheOf(table)
  const values = new Map<string, Record<string, unknown>>()
  for (const { rowId, columnId, newValue } of changes) {
    values.set(rowId, { ...values.get(rowId), [columnId]: newValue })
  }
  for (const block of cache.blocks.values()) {
    block.rows = block.rows.map((row) => {
      const next = values.get(row.id)
      return next ? withValues(table, row, next) : row
    })
  }
  notify(cache)
}

const withValues = (
  table: AnyTable,
  row: AnyRow,
  values: Record<string, unknown>
) =>
  constructRow(
    table,
    row.id,
    { ...(row.original as object), ...values },
    row.index,
    0
  )

export const serverRowModelFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as ServerTable
    const hasFilters = () => {
      const { columnFilters, quickSearch } = requestState(grid)
      return columnFilters.length > 0 || quickSearch !== ""
    }
    assignTableAPIs("serverRowModelFeature", table, {
      table_getIsServerRowModel: {
        fn: () => grid.options.dataSource !== undefined,
      },
      table_getServerBlockSize: {
        fn: () => grid.options.serverBlockSize ?? 100,
      },
      table_getServerRowCount: { fn: () => rowCount(syncCache(grid)) },
      table_getServerTotalRowCount: { fn: () => syncCache(grid).total },
      table_getServerRowState: {
        fn: (index: number): DataGridServerRowState => {
          const cache = syncCache(grid)
          const state = cache.blocks.get(
            Math.floor(index / cache.blockSize)
          )?.state
          return state === "loaded" || state === "failed" ? state : "loading"
        },
      },
      table_loadServerRows: {
        fn: (startRow: number, endRow: number) => {
          const cache = syncCache(grid)
          const end = Math.min(endRow, rowCount(cache))
          if (!cache.dataSource || end <= startRow) return
          const first = Math.floor(Math.max(0, startRow) / cache.blockSize)
          const last = Math.floor((end - 1) / cache.blockSize)
          for (let index = first; index <= last; index++) {
            if (!cache.blocks.has(index)) loadBlock(grid, cache, index)
          }
        },
      },
      table_retryServerRows: {
        fn: () => {
          const cache = syncCache(grid)
          const failed = [...cache.blocks]
            .filter(([, block]) => block.state === "failed")
            .map(([index]) => index)
          for (const index of failed) loadBlock(grid, cache, index)
          if (failed.length) notify(cache)
        },
      },
      table_refreshServerRows: {
        fn: () => {
          const cache = syncCache(grid)
          clearBlocks(cache)
          notify(cache)
        },
      },
      table_getServerEmptyReason: {
        fn: () => {
          if (syncCache(grid).total !== 0) return null
          return hasFilters() ? "no-matches" : "no-rows"
        },
      },
      table_subscribeServerRows: {
        fn: (listener: () => void) => {
          const { listeners } = cacheOf(grid)
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
      table_getServerRowsVersion: { fn: () => cacheOf(grid).version },
    })
  },
}

const draftCellsOf = (table: ServerTable) =>
  (table.atoms.editDraft?.get() as EditDraftState | undefined)?.cells

/** Core row model that builds the loaded rows of a Server Row Model, or defers to `clientRowModel`. */
export function createServerCoreRowModel(
  clientRowModel: <TFeatures extends TableFeatures, TData extends RowData>(
    table: Table<TFeatures, TData>
  ) => () => RowModel<TFeatures, TData>
) {
  return <TFeatures extends TableFeatures, TData extends RowData>(
    table: Table<TFeatures, TData>
  ): (() => RowModel<TFeatures, TData>) => {
    const grid = table as unknown as ServerTable
    const client = clientRowModel(table)
    const server = tableMemo({
      feature: "serverRowModelFeature",
      table,
      fnName: "table.getCoreRowModel",
      memoDeps: () => {
        const cache = syncCache(grid)
        return [cache.generation, cache.version, draftCellsOf(grid)]
      },
      fn: () => {
        const cache = syncCache(grid)
        const model: RowModel<TableFeatures, RowData> = {
          rows: [],
          flatRows: [],
          rowsById: makeObjectMap(),
        }
        const draft = draftCellsOf(grid)
        const indexes = [...cache.blocks.keys()].sort((a, b) => a - b)
        for (const index of indexes) {
          for (const loaded of cache.blocks.get(index)!.rows) {
            const changes = draft?.[loaded.id]
            // the Draft shows over the cached row until it is saved
            const row = changes
              ? withValues(
                  grid,
                  loaded,
                  Object.fromEntries(
                    Object.values(changes).map((c) => [c.columnId, c.newValue])
                  )
                )
              : loaded
            model.rows.push(row)
            model.rowsById[row.id] = row
          }
        }
        model.flatRows = model.rows
        return model as unknown as RowModel<TFeatures, TData>
      },
    })
    return () => (grid.options.dataSource ? server() : client())
  }
}
