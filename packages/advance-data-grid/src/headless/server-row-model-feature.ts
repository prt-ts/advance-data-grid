import {
  assignTableAPIs,
  constructRow,
  makeObjectMap,
  tableMemo,
  type ColumnFiltersState,
  type GroupingState,
  type Row,
  type RowData,
  type RowModel,
  type SortingState,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import { detailRowFeature } from "@/headless/detail-row-feature"
import {
  pivotRequestOf,
  pivotTotalRowId,
  type DataGridPivotResultColumn,
} from "@/headless/pivot-mode-feature"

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
  /** Columns the rows are grouped by, outermost first; empty when not grouping. */
  grouping: GroupingState
  /** Group values of the Group Row whose children are asked for, outermost first; empty for the top level. Rows above the last grouping level are Group Rows. */
  groupKeys: unknown[]
  /** Aggregation name by column id, for the values of Group Rows (in Pivot Mode, of the value columns); empty when not grouping. */
  aggregations: Record<string, string>
  /** In Pivot Mode: the pivot columns (outermost first) and value columns. Rows above the last grouping level are Group Rows; the last level, or a single total row with no grouping, holds the pivot values. */
  pivot?: { columns: string[]; values: string[] }
  /** Aborted when the request is no longer wanted (sort or filters changed, cache cleared). */
  signal: AbortSignal
}

export interface DataGridRowsResult<TData> {
  /** The rows from `startRow`; fewer than asked for means the end was reached. */
  rows: TData[]
  /** Total rows matching the request, when known. */
  rowCount?: number
  /** For Group Rows: the data rows under each one, in the order of `rows`. */
  childCounts?: number[]
  /** In Pivot Mode: the pivot result columns, each naming the row field that holds its value. */
  pivotResultColumns?: DataGridPivotResultColumn[]
}

/** Supplies rows for a Server Row Model. Keep it stable (module scope or `useMemo`): a new one clears the cache. */
export interface DataGridDataSource<TData> {
  getRows: (request: DataGridRowsRequest) => Promise<DataGridRowsResult<TData>>
}

/** Where a row of a Server Row Model is: loaded, on its way, or in a block that failed. */
export type DataGridServerRowState = "loaded" | "loading" | "failed"

export interface TableOptions_ServerRowModel<TData extends RowData> {
  /** Backs the Grid with a Server Row Model: rows load in blocks as the user scrolls. */
  dataSource?: DataGridDataSource<TData>
  /** Rows per block; 100 when omitted. */
  serverBlockSize?: number
}

export interface Table_ServerRowModel<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  getIsServerRowModel: () => boolean
  getServerBlockSize: () => number
  /** Rows to lay out: the total when known, else the loaded rows plus one block. */
  getServerRowCount: () => number
  /** Total rows when the Data Source has said, else undefined. */
  getServerTotalRowCount: () => number | undefined
  /** Rows in display order (open Group Rows followed by their children); rows not loaded are holes. */
  getServerRows: () => Row<TFeatures, TData>[]
  getServerRowState: (index: number) => DataGridServerRowState
  /** The rows `[start, end)` of the block holding the row at `index`, in display order. */
  getServerBlockRange: (index: number) => [number, number]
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
  /** In Pivot Mode: the result columns the Data Source last returned for the current pivot settings. */
  getServerPivotResultColumns: () => DataGridPivotResultColumn[] | undefined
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
    serverRowModelFeature: Table_ServerRowModel<TFeatures, TData>
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyTable = Table<TableFeatures, RowData>
type AnyRow = Row<TableFeatures, RowData> & {
  groupingColumnId?: string
  groupingValue?: unknown
  getIsExpanded: () => boolean
  getGroupingValue: (columnId: string) => unknown
  getGroupChildCount?: () => number
}

interface Block {
  state: "loading" | "loaded" | "failed"
  rows: AnyRow[]
  controller?: AbortController
}

/** The rows of one level: the top level, or the children of one Group Row. */
interface Store {
  groupKeys: unknown[]
  depth: number
  parent?: AnyRow
  /** Most rows the level can hold (the parent's child count), when known. */
  expected?: number
  blocks: Map<number, Block>
  total?: number
  /** End of the last full block loaded, when the total isn't known. */
  loadedEnd: number
}

/** A run of display rows that are consecutive rows of one store. */
interface Segment {
  start: number
  store: Store
  from: number
  to: number
}

interface Layout {
  generation: number
  version: number
  expanded: unknown
  rows: AnyRow[]
  segments: Segment[]
  size: number
  /** Every laid-out level knows its total. */
  exact: boolean
}

interface ServerCache {
  key: string
  groupingKey: string
  dataSource?: DataGridDataSource<RowData>
  blockSize: number
  generation: number
  root: Store
  /** Child stores by Group Row id; kept when a group collapses. */
  groups: Map<string, Store>
  layout?: Layout
  pivotResult?: {
    key: string
    json: string
    columns: DataGridPivotResultColumn[]
  }
  version: number
  listeners: Set<() => void>
}

type ServerTable = AnyTable & {
  options: TableOptions_ServerRowModel<RowData>
  atoms: Record<string, { get: () => unknown } | undefined>
}

const caches = new WeakMap<object, ServerCache>()

function newStore(
  groupKeys: unknown[] = [],
  parent?: AnyRow,
  expected?: number
): Store {
  return {
    groupKeys,
    depth: parent ? parent.depth + 1 : 0,
    parent,
    expected,
    blocks: new Map(),
    loadedEnd: 0,
  }
}

function cacheOf(table: AnyTable): ServerCache {
  let cache = caches.get(table)
  if (!cache) {
    cache = {
      key: "",
      groupingKey: "",
      blockSize: 100,
      generation: 0,
      root: newStore(),
      groups: new Map(),
      version: 0,
      listeners: new Set(),
    }
    caches.set(table, cache)
  }
  return cache
}

// the Aggregation named on each column (menu choice or definition); inline ones can't be sent
function aggregationsOf(table: ServerTable, grouping: GroupingState) {
  const aggregations: Record<string, string> = {}
  for (const column of table.getAllLeafColumns()) {
    const name = (column.columnDef as { aggregationFn?: unknown }).aggregationFn
    if (typeof name !== "string" || name === "auto") continue
    if (!grouping.includes(column.id)) aggregations[column.id] = name
  }
  return aggregations
}

function requestState(table: ServerTable) {
  const grouping = (table.atoms.grouping?.get() ?? []) as GroupingState
  const pivot = pivotRequestOf(table)
  return {
    sorting: (table.atoms.sorting?.get() ?? []) as SortingState,
    columnFilters: (table.atoms.columnFilters?.get() ??
      []) as ColumnFiltersState,
    quickSearch: String(table.atoms.globalFilter?.get() ?? ""),
    grouping,
    aggregations: pivot
      ? pivot.aggregations
      : grouping.length
        ? aggregationsOf(table, grouping)
        : {},
    ...(pivot && { pivot: { columns: pivot.columns, values: pivot.values } }),
  }
}

// a Group Row on the last grouping level of a pivot has no data rows to show
function canOpenGroupRow(table: ServerTable, row: AnyRow) {
  if (!isGroupRow(row)) return false
  if (!pivotRequestOf(table)) return true
  const grouping = (table.atoms.grouping?.get() ?? []) as GroupingState
  return row.depth < grouping.length - 1
}

function storesOf(cache: ServerCache) {
  return [cache.root, ...cache.groups.values()]
}

function clearBlocks(cache: ServerCache) {
  for (const store of storesOf(cache)) {
    for (const block of store.blocks.values()) block.controller?.abort()
  }
  cache.root.blocks.clear()
  cache.root.loadedEnd = 0
  cache.groups.clear()
  cache.layout = undefined
  cache.generation++
}

// Clears the cache when the request state, Data Source or block size changed.
function syncCache(table: ServerTable) {
  const cache = cacheOf(table)
  const dataSource = table.options.dataSource
  const blockSize = table.options.serverBlockSize ?? 100
  const state = requestState(table)
  const key = JSON.stringify(state)
  if (
    cache.key === key &&
    cache.dataSource === dataSource &&
    cache.blockSize === blockSize
  ) {
    return cache
  }
  clearBlocks(cache)
  const groupingKey = JSON.stringify([
    state.grouping,
    state.pivot !== undefined,
  ])
  if (cache.dataSource !== dataSource || cache.groupingKey !== groupingKey) {
    cache.root.total = undefined
  }
  cache.key = key
  cache.groupingKey = groupingKey
  cache.dataSource = dataSource
  cache.blockSize = blockSize
  return cache
}

function notify(cache: ServerCache) {
  cache.version++
  for (const listener of cache.listeners) listener()
}

function rowCount(store: Store, blockSize: number) {
  return (
    store.total ??
    Math.min(store.loadedEnd + blockSize, store.expected ?? Infinity)
  )
}

const isGroupRow = (row: AnyRow) => row.groupingColumnId !== undefined

function loadedRows(store: Store) {
  const rows: AnyRow[] = []
  const indexes = [...store.blocks.keys()].sort((a, b) => a - b)
  for (const index of indexes) rows.push(...store.blocks.get(index)!.rows)
  return rows
}

function childStore(cache: ServerCache, row: AnyRow, parent: Store) {
  let store = cache.groups.get(row.id)
  if (!store) {
    const count = row.getGroupChildCount?.()
    store = newStore(
      [...parent.groupKeys, row.groupingValue],
      row,
      count ? count : undefined
    )
    cache.groups.set(row.id, store)
  }
  return store
}

// Lays the levels out in display order: each open Group Row is followed by its children.
function layoutOf(table: ServerTable, cache: ServerCache): Layout {
  const expanded = table.atoms.expanded?.get()
  const last = cache.layout
  if (
    last &&
    last.generation === cache.generation &&
    last.version === cache.version &&
    last.expanded === expanded
  ) {
    return last
  }
  const rows: AnyRow[] = []
  const segments: Segment[] = []
  let exact = true
  const walk = (store: Store, base: number): number => {
    const count = rowCount(store, cache.blockSize)
    if (store.total === undefined) exact = false
    const loaded = loadedRows(store)
    let position = base
    let from = 0
    let next = 0
    const place = (to: number) => {
      if (to <= from) return
      segments.push({ start: position, store, from, to })
      while (next < loaded.length && loaded[next]!.index < to) {
        const row = loaded[next++]!
        rows[position + row.index - from] = row
      }
      position += to - from
      from = to
    }
    for (const row of loaded) {
      if (row.index >= count) break
      if (!canOpenGroupRow(table, row) || !row.getIsExpanded()) continue
      place(row.index + 1)
      position += walk(childStore(cache, row, store), position)
    }
    place(count)
    return position - base
  }
  const size = walk(cache.root, 0)
  rows.length = size
  cache.layout = {
    generation: cache.generation,
    version: cache.version,
    expanded,
    rows,
    segments,
    size,
    exact,
  }
  return cache.layout
}

function segmentAt(layout: Layout, index: number) {
  const { segments } = layout
  let low = 0
  let high = segments.length - 1
  while (low <= high) {
    const middle = (low + high) >> 1
    const segment = segments[middle]!
    if (index < segment.start) high = middle - 1
    else if (index >= segment.start + segment.to - segment.from)
      low = middle + 1
    else return middle
  }
  return -1
}

function groupRowId(
  parent: AnyRow | undefined,
  columnId: string,
  value: unknown
) {
  const id = `${columnId}:${String(value)}`
  return parent ? `${parent.id}>${id}` : id
}

function loadBlock(
  table: ServerTable,
  cache: ServerCache,
  store: Store,
  index: number
) {
  const dataSource = cache.dataSource
  if (!dataSource) return
  const controller = new AbortController()
  const block: Block = { state: "loading", rows: [], controller }
  store.blocks.set(index, block)
  const generation = cache.generation
  const startRow = index * cache.blockSize
  const endRow = startRow + cache.blockSize
  const state = requestState(table)
  const groupingColumnId = state.grouping[store.depth]
  const current = () =>
    cache.generation === generation && store.blocks.get(index) === block
  Promise.resolve()
    .then(() =>
      dataSource.getRows({
        startRow,
        endRow,
        ...state,
        groupKeys: store.groupKeys,
        signal: controller.signal,
      })
    )
    .then(
      (result) => {
        if (!current()) return
        block.state = "loaded"
        block.controller = undefined
        block.rows = result.rows.map((original, i) => {
          const rowIndex = startRow + i
          const row = constructRow(
            table,
            groupingColumnId !== undefined
              ? ""
              : state.pivot
                ? `${pivotTotalRowId}${rowIndex ? `-${rowIndex}` : ""}`
                : table.getRowId(original, rowIndex, store.parent),
            original,
            rowIndex,
            store.depth,
            undefined,
            store.parent?.id
          ) as AnyRow
          if (groupingColumnId !== undefined) {
            row.groupingColumnId = groupingColumnId
            row.groupingValue = row.getGroupingValue(groupingColumnId)
            row.id = groupRowId(
              store.parent,
              groupingColumnId,
              row.groupingValue
            )
            const count = result.childCounts?.[i] ?? 0
            row.getGroupChildCount = () => count
          }
          return row
        })
        if (result.pivotResultColumns && state.pivot) {
          const json = JSON.stringify(result.pivotResultColumns)
          if (cache.pivotResult?.json !== json) {
            cache.pivotResult = {
              key: JSON.stringify(state.pivot),
              json,
              columns: result.pivotResultColumns,
            }
          }
        }
        if (result.rowCount !== undefined) store.total = result.rowCount
        else if (result.rows.length < cache.blockSize) {
          store.total = startRow + result.rows.length
        } else store.loadedEnd = Math.max(store.loadedEnd, endRow)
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
  getDefaultTableOptions: <
    TFeatures extends TableFeatures,
    TData extends RowData,
  >(
    table: Table<TFeatures, TData>
  ) => {
    const grid = table as unknown as ServerTable
    const fallback = detailRowFeature.getDefaultTableOptions?.(table)
      ?.getRowCanExpand as ((row: Row<TFeatures, TData>) => boolean) | undefined
    return {
      // a server Group Row can open before its children are loaded
      getRowCanExpand: (row: Row<TFeatures, TData>) =>
        (grid.options.dataSource !== undefined &&
          canOpenGroupRow(grid, row as unknown as AnyRow)) ||
        (fallback?.(row) ?? row.subRows.length > 0),
    }
  },
  constructTableAPIs: (table) => {
    const grid = table as unknown as ServerTable
    const hasFilters = () => {
      const { columnFilters, quickSearch } = requestState(grid)
      return columnFilters.length > 0 || quickSearch !== ""
    }
    const cache = () => syncCache(grid)
    const layout = () => layoutOf(grid, cache())
    // where the display row at `index` sits: its store and its index there
    const locate = (index: number) => {
      const current = layout()
      const segment = current.segments[segmentAt(current, index)]
      if (!segment) return undefined
      return { segment, storeIndex: segment.from + index - segment.start }
    }
    assignTableAPIs("serverRowModelFeature", table, {
      table_getIsServerRowModel: {
        fn: () => grid.options.dataSource !== undefined,
      },
      table_getServerBlockSize: {
        fn: () => grid.options.serverBlockSize ?? 100,
      },
      table_getServerRowCount: { fn: () => layout().size },
      table_getServerTotalRowCount: {
        fn: () => {
          const current = layout()
          return current.exact ? current.size : undefined
        },
      },
      table_getServerRows: { fn: () => layout().rows },
      table_getServerRowState: {
        fn: (index: number): DataGridServerRowState => {
          const location = locate(index)
          const state = location?.segment.store.blocks.get(
            Math.floor(location.storeIndex / cache().blockSize)
          )?.state
          return state === "loaded" || state === "failed" ? state : "loading"
        },
      },
      table_getServerBlockRange: {
        fn: (index: number): [number, number] => {
          const location = locate(index)
          if (!location) return [index, index + 1]
          const { segment, storeIndex } = location
          const size = cache().blockSize
          const blockStart = Math.floor(storeIndex / size) * size
          const toDisplay = (storeRow: number) =>
            segment.start + storeRow - segment.from
          return [
            toDisplay(Math.max(blockStart, segment.from)),
            toDisplay(Math.min(blockStart + size, segment.to)),
          ]
        },
      },
      table_loadServerRows: {
        fn: (startRow: number, endRow: number) => {
          const current = syncCache(grid)
          if (!current.dataSource) return
          const laidOut = layoutOf(grid, current)
          const { segments } = laidOut
          const end = Math.min(endRow, laidOut.size)
          const start = Math.max(0, startRow)
          if (end <= start) return
          const first = Math.max(0, segmentAt(laidOut, start))
          for (let i = first; i < segments.length; i++) {
            const segment = segments[i]!
            if (segment.start >= end) break
            const length = segment.to - segment.from
            const from =
              segment.from + Math.max(start, segment.start) - segment.start
            const to =
              segment.from +
              Math.min(end, segment.start + length) -
              segment.start
            if (to <= from) continue
            const firstBlock = Math.floor(from / current.blockSize)
            const lastBlock = Math.floor((to - 1) / current.blockSize)
            for (let index = firstBlock; index <= lastBlock; index++) {
              if (!segment.store.blocks.has(index)) {
                loadBlock(grid, current, segment.store, index)
              }
            }
          }
        },
      },
      table_retryServerRows: {
        fn: () => {
          const current = syncCache(grid)
          let retried = false
          for (const store of storesOf(current)) {
            const failed = [...store.blocks]
              .filter(([, block]) => block.state === "failed")
              .map(([index]) => index)
            for (const index of failed) loadBlock(grid, current, store, index)
            retried ||= failed.length > 0
          }
          if (retried) notify(current)
        },
      },
      table_refreshServerRows: {
        fn: () => {
          const current = syncCache(grid)
          clearBlocks(current)
          notify(current)
        },
      },
      table_getServerEmptyReason: {
        fn: () => {
          if (syncCache(grid).root.total !== 0) return null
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
      table_getServerPivotResultColumns: {
        fn: () => {
          const result = cacheOf(grid).pivotResult
          const pivot = pivotRequestOf(grid)
          if (!result || !pivot) return undefined
          const key = JSON.stringify({
            columns: pivot.columns,
            values: pivot.values,
          })
          return result.key === key ? result.columns : undefined
        },
      },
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
        // Group Rows hold their loaded children as sub-rows
        const add = (store: Store, into: AnyRow[]) => {
          for (const row of loadedRows(store)) {
            into.push(row)
            model.flatRows.push(row)
            model.rowsById[row.id] = row
            if (!isGroupRow(row)) continue
            const children = cache.groups.get(row.id)
            row.subRows = []
            if (children) add(children, row.subRows as AnyRow[])
          }
        }
        add(cache.root, model.rows as AnyRow[])
        return model as unknown as RowModel<TFeatures, TData>
      },
    })
    return () => (grid.options.dataSource ? server() : client())
  }
}
