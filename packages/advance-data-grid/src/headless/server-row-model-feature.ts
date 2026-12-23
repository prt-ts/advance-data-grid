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

import type { AdvancedFilterModel } from "@/headless/advanced-filter"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import type {
  DataGridSetFilterValue,
  DataGridSetFilterValuesRequest,
} from "@/headless/set-filter"

/** What the Grid asks a Data Source for: a row range plus the current sort, filters, Quick Search and Advanced Filter. */
export interface DataGridRowsRequest {
  /** First row, inclusive. */
  startRow: number
  /** Last row, exclusive. */
  endRow: number
  sorting: SortingState
  /** Column filters as set in the grid; Condition Filters are `ConditionFilterModel`s. */
  columnFilters: ColumnFiltersState
  quickSearch: string
  /** The Advanced Filter without incomplete conditions; `null` when it filters nothing. */
  advancedFilter: AdvancedFilterModel | null
  /** Page-number mode (`serverPaging`): the page asked for, from 0. */
  pageIndex?: number
  /** Page-number mode: rows per page. */
  pageSize?: number
  /** Aborted when the request is no longer wanted (sort or filters changed, cache cleared). */
  signal: AbortSignal
}

export interface DataGridRowsResult<TData> {
  /** The rows from `startRow`; fewer than asked for means the end was reached. */
  rows: TData[]
  /** Total rows matching the request, when known. */
  rowCount?: number
}

/** Supplies rows for a Server Row Model. Keep it stable (module scope or `useMemo`): a new one clears the cache. */
export interface DataGridDataSource<TData> {
  getRows: (request: DataGridRowsRequest) => Promise<DataGridRowsResult<TData>>
  /** A column's distinct values for its Set Filter, in display order; without it the Set Filter lists loaded rows only. */
  getSetFilterValues?: (
    request: DataGridSetFilterValuesRequest
  ) => Promise<DataGridSetFilterValue[]>
}

/** Where a row of a Server Row Model is: loaded, on its way, or in a block that failed. */
export type DataGridServerRowState = "loaded" | "loading" | "failed"

export interface TableOptions_ServerRowModel<TData extends RowData> {
  /** Backs the Grid with a Server Row Model: rows load in blocks as the user scrolls. */
  dataSource?: DataGridDataSource<TData>
  /** Rows per block; 100 when omitted. */
  serverBlockSize?: number
  /** Pages with numbers instead of endless scrolling: one page loads at a time (stock `pagination` state). */
  serverPaging?: boolean
}

export interface Table_ServerRowModel {
  getIsServerRowModel: () => boolean
  getServerBlockSize: () => number
  getIsServerPaging: () => boolean
  /** Page shown in page-number mode: `pagination.pageIndex`, or 0 once the sort or filters changed. */
  getServerPageIndex: () => number
  /** Server index of the first laid-out row: the page's first row when paging, else 0. Row positions below count from it. */
  getServerRowOffset: () => number
  /** Rows to lay out: the total (or the page's rows) when known, else the loaded rows plus one block. */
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
  paging: boolean
  /** Page-number mode: the page's first row. */
  offset: number
  pageQuery?: string
  pageSeen?: number
  stalePageIndex?: number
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
  getActiveAdvancedFilter?: () => AdvancedFilterModel | null
}

const caches = new WeakMap<object, ServerCache>()

function cacheOf(table: AnyTable): ServerCache {
  let cache = caches.get(table)
  if (!cache) {
    cache = {
      key: "",
      blockSize: 100,
      paging: false,
      offset: 0,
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

type RequestState = Omit<DataGridRowsRequest, "startRow" | "endRow" | "signal">

function requestState(table: ServerTable): RequestState {
  const query = {
    sorting: (table.atoms.sorting?.get() ?? []) as SortingState,
    columnFilters: (table.atoms.columnFilters?.get() ??
      []) as ColumnFiltersState,
    quickSearch: String(table.atoms.globalFilter?.get() ?? ""),
    advancedFilter: table.getActiveAdvancedFilter?.() ?? null,
  }
  if (!table.options.serverPaging) return query
  const { pageSize } = paginationOf(table)
  return { ...query, pageIndex: pageIndexOf(table, query), pageSize }
}

function paginationOf(table: ServerTable) {
  return (table.atoms.pagination?.get() ?? {
    pageIndex: 0,
    pageSize: 100,
  }) as { pageIndex: number; pageSize: number }
}

// a new sort, filter or Quick Search shows the first page until `pagination` catches up
function pageIndexOf(table: ServerTable, query: object) {
  const cache = cacheOf(table)
  const { pageIndex } = paginationOf(table)
  const key = JSON.stringify(query)
  const changed = cache.pageQuery !== undefined && cache.pageQuery !== key
  if (changed && pageIndex === cache.pageSeen) cache.stalePageIndex = pageIndex
  else if (pageIndex !== cache.stalePageIndex) cache.stalePageIndex = undefined
  cache.pageQuery = key
  cache.pageSeen = pageIndex
  return cache.stalePageIndex === undefined ? pageIndex : 0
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
  const state = requestState(table)
  const blockSize = state.pageSize ?? table.options.serverBlockSize ?? 100
  const key = JSON.stringify(state)
  cache.paging = state.pageSize !== undefined
  cache.offset = cache.paging ? (state.pageIndex ?? 0) * blockSize : 0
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
  if (cache.paging) {
    if (cache.total !== undefined) {
      return Math.max(0, Math.min(cache.blockSize, cache.total - cache.offset))
    }
    const page = cache.blocks.get(cache.offset / cache.blockSize)
    return page?.state === "loaded" ? page.rows.length : cache.blockSize
  }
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
      table_getServerBlockSize: { fn: () => syncCache(grid).blockSize },
      table_getIsServerPaging: {
        fn: () => Boolean(grid.options.dataSource && grid.options.serverPaging),
      },
      table_getServerPageIndex: {
        fn: () => requestState(grid).pageIndex ?? 0,
      },
      table_getServerRowOffset: { fn: () => syncCache(grid).offset },
      table_getServerRowCount: { fn: () => rowCount(syncCache(grid)) },
      table_getServerTotalRowCount: { fn: () => syncCache(grid).total },
      table_getServerRowState: {
        fn: (index: number): DataGridServerRowState => {
          const cache = syncCache(grid)
          const state = cache.blocks.get(
            Math.floor((index + cache.offset) / cache.blockSize)
          )?.state
          return state === "loaded" || state === "failed" ? state : "loading"
        },
      },
      table_loadServerRows: {
        fn: (startRow: number, endRow: number) => {
          const cache = syncCache(grid)
          const end = Math.min(endRow, rowCount(cache))
          if (!cache.dataSource || end <= startRow) return
          const { offset, blockSize } = cache
          const first = Math.floor((Math.max(0, startRow) + offset) / blockSize)
          const last = Math.floor((end - 1 + offset) / blockSize)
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
        return [cache.generation, cache.version]
      },
      fn: () => {
        const cache = syncCache(grid)
        const model: RowModel<TableFeatures, RowData> = {
          rows: [],
          flatRows: [],
          rowsById: makeObjectMap(),
        }
        const indexes = [...cache.blocks.keys()].sort((a, b) => a - b)
        for (const index of indexes) {
          for (const row of cache.blocks.get(index)!.rows) {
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
