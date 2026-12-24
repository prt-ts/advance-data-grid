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

import type { AdvancedFilterModel } from "@/headless/advanced-filter"
import type {
  CellChange,
  EditTransaction,
} from "@/headless/cell-editing-feature"
import type { EditDraftState } from "@/headless/edit-draft-feature"
import { withEditedValues } from "@/headless/edited-rows"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import { detailRowFeature } from "@/headless/detail-row-feature"
import type {
  DataGridSetFilterValue,
  DataGridSetFilterValuesRequest,
} from "@/headless/set-filter"
import {
  pivotRequestOf,
  pivotTotalRowId,
  type DataGridPivotResultColumn,
} from "@/headless/pivot-mode-feature"
import {
  getCurrentFilters,
  hasCurrentFilters,
} from "@/headless/current-filters"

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
  /** A column's distinct values for its Set Filter, in display order; without it the Set Filter lists loaded rows only. */
  getSetFilterValues?: (
    request: DataGridSetFilterValuesRequest
  ) => Promise<DataGridSetFilterValue[]>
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
  /** Pages with numbers instead of endless scrolling: one page loads at a time (stock `pagination` state). */
  serverPaging?: boolean
}

export interface Table_ServerRowModel<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  /** Whether rows come from a Data Source. */
  getIsServerRowModel: () => boolean
  /** The `serverBlockSize` in use. */
  getServerBlockSize: () => number
  /** Whether the Data Source loads one page at a time. */
  getIsServerPaging: () => boolean
  /** Page shown in page-number mode: `pagination.pageIndex`, or 0 once the sort or filters changed. */
  getServerPageIndex: () => number
  /** Server index of the first top-level row laid out: the page's first row when paging, else 0. */
  getServerRowOffset: () => number
  /** Rows to lay out: the total (or the page's rows) when known, else the loaded rows plus one block. */
  getServerRowCount: () => number
  /** Page-number mode: top-level rows on the page shown (a page counts top-level Group Rows, not their children). */
  getServerPageRowCount: () => number
  /** Total rows when the Data Source has said (top-level rows when paging), else undefined. */
  getServerTotalRowCount: () => number | undefined
  /** Rows in display order (open Group Rows followed by their children); rows not loaded are holes. */
  getServerRows: () => Row<TFeatures, TData>[]
  /** Whether the row at an index is loaded, loading or failed. */
  getServerRowState: (index: number) => DataGridServerRowState
  /** The rows `[start, end)` of the block holding the row at `index`, in display order. */
  getServerBlockRange: (index: number) => [number, number]
  /** Requests the blocks covering rows `startRow` to `endRow` (exclusive) that aren't cached. */
  loadServerRows: (startRow: number, endRow: number) => void
  /** Requests the failed blocks again. */
  retryServerRows: () => void
  /** Clears the cache; the rows on screen load again. */
  refreshServerRows: () => void
  /** Why the Data Source shows no rows, or `null` when it has rows. */
  getServerEmptyReason: () => DataGridEmptyReason | null
  /** For `useSyncExternalStore`: called when a block arrives or fails. */
  subscribeServerRows: (listener: () => void) => () => void
  /** Goes up each time server rows change. */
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
  draft: DraftCells
  rows: AnyRow[]
  segments: Segment[]
  size: number
  /** Every laid-out level knows its total. */
  exact: boolean
}

interface ServerCache {
  key: string
  groupingKey: string
  /** Whether a Data Source was set; a new Data Source object alone doesn't refetch. */
  hasDataSource: boolean
  blockSize: number
  paging: boolean
  /** Page-number mode: the page's first row. */
  offset: number
  pageQuery?: string
  pageSeen?: number
  stalePageIndex?: number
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
      hasDataSource: false,
      blockSize: 100,
      paging: false,
      offset: 0,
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

type RequestState = Omit<
  DataGridRowsRequest,
  "startRow" | "endRow" | "signal" | "groupKeys"
>

function requestState(table: ServerTable): RequestState {
  const grouping = (table.atoms.grouping?.get() ?? []) as GroupingState
  const pivot = pivotRequestOf(table)
  const query = {
    sorting: (table.atoms.sorting?.get() ?? []) as SortingState,
    ...getCurrentFilters(table),
    grouping,
    aggregations: pivot
      ? pivot.aggregations
      : grouping.length
        ? aggregationsOf(table, grouping)
        : {},
    ...(pivot && { pivot: { columns: pivot.columns, values: pivot.values } }),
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

/** Keeps the page after filters, sort and page were set together. */
export function keepServerPage(table: object) {
  const cache = cacheOf(table as ServerTable)
  cache.pageQuery = undefined
  cache.stalePageIndex = undefined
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

// Clears the cache when the request state or block size changed, or a Data Source came or went.
function syncCache(table: ServerTable) {
  const cache = cacheOf(table)
  const hasDataSource = table.options.dataSource !== undefined
  const state = requestState(table)
  const blockSize = state.pageSize ?? table.options.serverBlockSize ?? 100
  const key = JSON.stringify(state)
  cache.paging = state.pageSize !== undefined
  cache.offset = cache.paging ? (state.pageIndex ?? 0) * blockSize : 0
  if (
    cache.key === key &&
    cache.hasDataSource === hasDataSource &&
    cache.blockSize === blockSize
  ) {
    return cache
  }
  clearBlocks(cache)
  const groupingKey = JSON.stringify([
    state.grouping,
    state.pivot !== undefined,
  ])
  if (
    cache.hasDataSource !== hasDataSource ||
    cache.groupingKey !== groupingKey
  ) {
    cache.root.total = undefined
  }
  cache.key = key
  cache.groupingKey = groupingKey
  cache.hasDataSource = hasDataSource
  cache.blockSize = blockSize
  return cache
}

function notify(cache: ServerCache) {
  cache.version++
  for (const listener of cache.listeners) listener()
}

// end of the top level's rows when paging: the page's last row
function pageEnd(cache: ServerCache) {
  const { root, offset, blockSize } = cache
  if (root.total !== undefined) {
    return Math.max(offset, Math.min(offset + blockSize, root.total))
  }
  const page = root.blocks.get(offset / blockSize)
  return offset + (page?.state === "loaded" ? page.rows.length : blockSize)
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
  const draft = draftCellsOf(table)
  const last = cache.layout
  if (
    last &&
    last.generation === cache.generation &&
    last.version === cache.version &&
    last.expanded === expanded &&
    last.draft === draft
  ) {
    return last
  }
  const rows: AnyRow[] = []
  const segments: Segment[] = []
  let exact = true
  const walk = (store: Store, base: number): number => {
    const paged = cache.paging && store === cache.root
    const count = paged ? pageEnd(cache) : rowCount(store, cache.blockSize)
    if (store.total === undefined) exact = false
    const loaded = loadedRows(store)
    let position = base
    let from = paged ? cache.offset : 0
    let next = 0
    while (next < loaded.length && loaded[next]!.index < from) next++
    const place = (to: number) => {
      if (to <= from) return
      segments.push({ start: position, store, from, to })
      while (next < loaded.length && loaded[next]!.index < to) {
        const row = loaded[next++]!
        rows[position + row.index - from] = withDraft(table, row, draft)
      }
      position += to - from
      from = to
    }
    for (const row of loaded) {
      if (row.index < from) continue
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
    draft,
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
  const dataSource = table.options.dataSource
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

/** Writes saved changes into the cached rows, by column id, without refetching. */
export function updateServerRows(anyTable: unknown, changes: CellChange[]) {
  if (!changes.length) return
  const table = anyTable as ServerTable
  const cache = cacheOf(table)
  const values = new Map<string, Record<string, unknown>>()
  for (const { rowId, columnId, newValue } of changes) {
    values.set(rowId, { ...values.get(rowId), [columnId]: newValue })
  }
  for (const store of storesOf(cache)) {
    for (const block of store.blocks.values()) {
      block.rows = block.rows.map((row) => {
        const next = values.get(row.id)
        return next ? withValues(table, row, next) : row
      })
    }
  }
  cache.layout = undefined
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
    withEditedValues(
      row.original,
      values,
      (columnId) =>
        Object.hasOwn(row.original as object, columnId) ||
        (
          table.getColumn(columnId)?.columnDef as
            { accessorKey?: unknown } | undefined
        )?.accessorKey === columnId
    ),
    row.index,
    row.depth,
    undefined,
    row.parentId
  ) as AnyRow

type DraftCells = EditDraftState["cells"] | undefined
const drafted = new WeakMap<AnyRow, { changes: unknown; row: AnyRow }>()

// the Draft shows over the cached row until it is saved
function withDraft(table: AnyTable, loaded: AnyRow, draft: DraftCells) {
  const changes = draft?.[loaded.id]
  if (!changes) return loaded
  const last = drafted.get(loaded)
  if (last?.changes === changes) return last.row
  const row = withValues(
    table,
    loaded,
    Object.fromEntries(
      Object.values(changes).map((c) => [c.columnId, c.newValue])
    )
  )
  drafted.set(loaded, { changes, row })
  return row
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
      table_getServerBlockSize: { fn: () => cache().blockSize },
      table_getIsServerPaging: {
        fn: () => Boolean(grid.options.dataSource && grid.options.serverPaging),
      },
      table_getServerPageIndex: {
        fn: () => requestState(grid).pageIndex ?? 0,
      },
      table_getServerRowOffset: { fn: () => cache().offset },
      table_getServerRowCount: { fn: () => layout().size },
      table_getServerPageRowCount: {
        fn: () => {
          const current = cache()
          return current.paging ? pageEnd(current) - current.offset : 0
        },
      },
      table_getServerTotalRowCount: {
        fn: () => {
          if (cache().paging) return cache().root.total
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
          if (!current.hasDataSource) return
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
          ;(
            grid as { refreshSetFilterValues?: () => void }
          ).refreshSetFilterValues?.()
        },
      },
      table_getServerEmptyReason: {
        fn: () => {
          if (syncCache(grid).root.total !== 0) return null
          return hasCurrentFilters(getCurrentFilters(grid))
            ? "no-matches"
            : "no-rows"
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
        // Group Rows hold their loaded children as sub-rows
        const add = (store: Store, into: AnyRow[]) => {
          for (const loaded of loadedRows(store)) {
            const row = withDraft(grid, loaded, draft)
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
