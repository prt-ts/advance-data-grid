import {
  assignTableAPIs,
  makeStateUpdater,
  type ColumnFiltersState,
  type OnChangeFn,
  type RowData,
  type RowSelectionState,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type { AdvancedFilterModel } from "@/headless/advanced-filter"
import { getQuickSearch } from "@/headless/quick-search-feature"

/** `"all"`: every row; `"filtered"`: every row matching the current filters. */
export type RowSelectAllScope = "all" | "filtered"

/** The select-all the user last chose, or `null` when rows were picked one by one. */
export type RowSelectAllState = RowSelectAllScope | null

/** The filter a Server Row Model's select-all was made under. */
export interface RowSelectionFilter {
  columnFilters: ColumnFiltersState
  quickSearch: string
  advancedFilter: AdvancedFilterModel | null
}

/** The selection as a consumer sends it to a server: ids, or a scope minus exclusions. */
export type RowSelectionModel =
  | { kind: "rows"; rowIds: string[] }
  | {
      kind: RowSelectAllScope
      exceptRowIds: string[]
      /** With a Server Row Model: the rows matching this filter, minus `exceptRowIds`. */
      filter?: RowSelectionFilter
    }

export type RowSelectAllCheckedState = "all" | "some" | "none"

export interface TableState_RowSelectAll {
  rowSelectAll: RowSelectAllState
}

export interface TableOptions_RowSelectAll {
  /** What the header checkbox selects; `"filtered"` when omitted. */
  rowSelectAllScope?: RowSelectAllScope
  onRowSelectAllChange?: OnChangeFn<RowSelectAllState>
}

export interface Table_RowSelectAll {
  setRowSelectAll: (updater: Updater<RowSelectAllState>) => void
  getRowSelectAllScope: () => RowSelectAllScope
  /** Selects exactly the selectable rows in the scope; with a Server Row Model, every row matching the filter, loaded or not. */
  selectAllRows: (scope?: RowSelectAllScope) => void
  /** Selects the rows the grid has loaded (all filtered rows without a Server Row Model). */
  selectLoadedRows: () => void
  clearRowSelection: () => void
  /** Clears when every row in the scope is selected, otherwise selects them all. */
  toggleRowSelectAll: (scope?: RowSelectAllScope) => void
  getRowSelectAllCheckedState: (
    scope?: RowSelectAllScope
  ) => RowSelectAllCheckedState
  getRowSelectionModel: () => RowSelectionModel
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    rowSelectAllFeature: TableFeature
  }
  interface TableState_FeatureMap {
    rowSelectAllFeature: TableState_RowSelectAll
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowSelectAllFeature: TableOptions_RowSelectAll
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowSelectAllFeature: Table_RowSelectAll
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface SelectableRow {
  id: string
  getCanSelect: () => boolean
}
interface RowModelLike {
  flatRows: SelectableRow[]
}
type ReadAtom<T> = { get: () => T }
type SelectAllTable = Table_RowSelectAll & {
  options: TableOptions_RowSelectAll & {
    enableRowSelection?: unknown
    onRowSelectionChange?: OnChangeFn<RowSelectionState>
  }
  atoms: {
    rowSelection?: ReadAtom<RowSelectionState>
    rowSelectAll?: ReadAtom<RowSelectAllState>
    columnFilters?: ReadAtom<ColumnFiltersState>
    globalFilter?: ReadAtom<unknown>
  }
  getCoreRowModel: () => RowModelLike
  getFilteredRowModel?: () => RowModelLike
  setRowSelection: (updater: Updater<RowSelectionState>) => void
  getIsServerRowModel?: () => boolean
  getActiveAdvancedFilter?: () => AdvancedFilterModel | null
  getServerTotalRowCount?: () => number | undefined
  subscribeServerRows?: (listener: () => void) => () => void
}

// A Server Row Model select-all: the rows seen so far, so a row the user cleared stays cleared when it loads again.
interface ServerSelectAll {
  filter: RowSelectionFilter
  key: string
  seen: Set<string>
}

const serverSelectAlls = new WeakMap<object, ServerSelectAll>()
const subscribed = new WeakSet<object>()

const isServer = (table: SelectAllTable) =>
  table.getIsServerRowModel?.() === true

function currentFilter(table: SelectAllTable): RowSelectionFilter {
  return {
    columnFilters: table.atoms.columnFilters?.get() ?? [],
    quickSearch: getQuickSearch(table),
    advancedFilter: table.getActiveAdvancedFilter?.() ?? null,
  }
}

// The select-all in force, unless it was cleared or the filter has changed since.
function activeServerSelectAll(table: SelectAllTable) {
  const selectAll = serverSelectAlls.get(table)
  if (!selectAll || !isServer(table) || !table.atoms.rowSelectAll?.get()) {
    return undefined
  }
  return selectAll.key === JSON.stringify(currentFilter(table))
    ? selectAll
    : undefined
}

function serverExclusions(table: SelectAllTable, selectAll: ServerSelectAll) {
  const selection = selectedIds(table)
  return [...selectAll.seen].filter((id) => !selection[id])
}

// Selects the rows of each block as it arrives; a filter change ends the select-all.
function syncServerSelectAll(table: SelectAllTable) {
  const selectAll = serverSelectAlls.get(table)
  if (!selectAll || !table.atoms.rowSelectAll?.get()) return
  if (!activeServerSelectAll(table)) {
    table.clearRowSelection()
    return
  }
  const added: RowSelectionState = {}
  for (const row of scopeRows(table, "all")) {
    if (selectAll.seen.has(row.id)) continue
    selectAll.seen.add(row.id)
    added[row.id] = true
  }
  if (Object.keys(added).length) {
    table.setRowSelection((old) => ({ ...old, ...added }))
  }
}

function scopeModel(table: SelectAllTable, scope: RowSelectAllScope) {
  return scope === "filtered" && table.getFilteredRowModel
    ? table.getFilteredRowModel()
    : table.getCoreRowModel()
}

function scopeRows(table: SelectAllTable, scope: RowSelectAllScope) {
  return scopeModel(table, scope).flatRows.filter((row) => row.getCanSelect())
}

// Recomputes only when one of the inputs changes identity.
function memoize<TArgs extends unknown[], TResult>(
  deps: (...args: TArgs) => unknown[],
  compute: (...args: TArgs) => TResult
) {
  let last: { deps: unknown[]; result: TResult } | undefined
  return (...args: TArgs) => {
    const next = deps(...args)
    if (last && next.every((dep, i) => Object.is(dep, last?.deps[i]))) {
      return last.result
    }
    last = { deps: next, result: compute(...args) }
    return last.result
  }
}

function selectedIds(table: SelectAllTable) {
  return table.atoms.rowSelection?.get() ?? {}
}

export const rowSelectAllFeature: TableFeature = {
  getInitialState: (initialState) => ({
    rowSelectAll: null,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    // Selection is opt-in so grids without it don't announce every row as unselected.
    enableRowSelection: false,
    onRowSelectAllChange: makeStateUpdater("rowSelectAll", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as SelectAllTable
    const scopeOf = (scope?: RowSelectAllScope) =>
      scope ?? table.options.rowSelectAllScope ?? "filtered"
    const inputs = (scope: RowSelectAllScope) => [
      scope,
      selectedIds(table),
      scopeModel(table, scope),
      table.options.enableRowSelection,
    ]
    const serverCheckedState = (): RowSelectAllCheckedState => {
      const selectAll = activeServerSelectAll(table)
      if (selectAll) {
        return serverExclusions(table, selectAll).length ? "some" : "all"
      }
      const selection = selectedIds(table)
      if (Object.keys(selection).length === 0) return "none"
      const rows = scopeRows(table, "all")
      return rows.length === table.getServerTotalRowCount?.() &&
        rows.every((row) => selection[row.id])
        ? "all"
        : "some"
    }
    const computeCheckedState = memoize(
      inputs,
      (scope: RowSelectAllScope): RowSelectAllCheckedState => {
        const selection = selectedIds(table)
        if (Object.keys(selection).length === 0) return "none"
        const rows = scopeRows(table, scope)
        return rows.length > 0 && rows.every((row) => selection[row.id])
          ? "all"
          : "some"
      }
    )
    const checkedState = (scope?: RowSelectAllScope) =>
      isServer(table)
        ? serverCheckedState()
        : computeCheckedState(scopeOf(scope))
    const serverModel = (): RowSelectionModel => {
      const selectAll = activeServerSelectAll(table)
      if (selectAll) {
        return {
          kind: "filtered",
          exceptRowIds: serverExclusions(table, selectAll),
          filter: selectAll.filter,
        }
      }
      if (serverSelectAlls.has(table)) return { kind: "rows", rowIds: [] }
      return { kind: "rows", rowIds: Object.keys(selectedIds(table)) }
    }
    const computeModel = memoize(
      (scope: RowSelectAllScope | null) =>
        scope ? inputs(scope) : [scope, selectedIds(table)],
      (scope: RowSelectAllScope | null): RowSelectionModel => {
        const selection = selectedIds(table)
        const rowIds = Object.keys(selection)
        if (!scope || rowIds.length === 0) return { kind: "rows", rowIds }
        const rows = scopeRows(table, scope)
        const inScope = new Set(rows.map((row) => row.id))
        if (rowIds.some((id) => !inScope.has(id))) {
          return { kind: "rows", rowIds }
        }
        return {
          kind: scope,
          exceptRowIds: rows
            .filter((row) => !selection[row.id])
            .map((row) => row.id),
        }
      }
    )
    assignTableAPIs("rowSelectAllFeature", anyTable, {
      table_setRowSelectAll: {
        fn: (updater: Updater<RowSelectAllState>) =>
          table.options.onRowSelectAllChange?.(updater),
      },
      table_getRowSelectAllScope: { fn: () => scopeOf() },
      table_selectAllRows: {
        fn: (scope?: RowSelectAllScope) => {
          if (isServer(table)) {
            const filter = currentFilter(table)
            const rows = scopeRows(table, "all")
            serverSelectAlls.set(table, {
              filter,
              key: JSON.stringify(filter),
              seen: new Set(rows.map((row) => row.id)),
            })
            if (!subscribed.has(table) && table.subscribeServerRows) {
              subscribed.add(table)
              table.subscribeServerRows(() => syncServerSelectAll(table))
            }
            const next: RowSelectionState = {}
            for (const row of rows) next[row.id] = true
            table.setRowSelection(next)
            table.setRowSelectAll("filtered")
            return
          }
          const resolved = scopeOf(scope)
          const next: RowSelectionState = {}
          for (const row of scopeRows(table, resolved)) next[row.id] = true
          table.setRowSelection(next)
          table.setRowSelectAll(resolved)
        },
      },
      table_selectLoadedRows: {
        fn: () => {
          serverSelectAlls.delete(table)
          const next: RowSelectionState = {}
          for (const row of scopeRows(table, "filtered")) next[row.id] = true
          table.setRowSelection(next)
          table.setRowSelectAll(null)
        },
      },
      table_clearRowSelection: {
        fn: () => {
          serverSelectAlls.delete(table)
          table.setRowSelection({})
          table.setRowSelectAll(null)
        },
      },
      table_toggleRowSelectAll: {
        fn: (scope?: RowSelectAllScope) => {
          if (checkedState(scope) === "all") table.clearRowSelection()
          else table.selectAllRows(scope)
        },
      },
      table_getRowSelectAllCheckedState: {
        fn: (scope?: RowSelectAllScope) => checkedState(scope),
      },
      table_getRowSelectionModel: {
        fn: () =>
          isServer(table)
            ? serverModel()
            : computeModel(table.atoms.rowSelectAll?.get() ?? null),
      },
    })
  },
}
