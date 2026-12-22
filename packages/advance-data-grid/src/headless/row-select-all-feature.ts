import {
  assignTableAPIs,
  makeStateUpdater,
  type OnChangeFn,
  type RowData,
  type RowSelectionState,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

/** `"all"`: every row; `"filtered"`: every row matching the current filters. */
export type RowSelectAllScope = "all" | "filtered"

/** The select-all the user last chose, or `null` when rows were picked one by one. */
export type RowSelectAllState = RowSelectAllScope | null

/** The selection as a consumer sends it to a server: ids, or a scope minus exclusions. */
export type RowSelectionModel =
  | { kind: "rows"; rowIds: string[] }
  | { kind: RowSelectAllScope; exceptRowIds: string[] }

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
  /** Selects exactly the selectable rows in the scope. */
  selectAllRows: (scope?: RowSelectAllScope) => void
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
  }
  getCoreRowModel: () => RowModelLike
  getFilteredRowModel?: () => RowModelLike
  setRowSelection: (updater: Updater<RowSelectionState>) => void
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
      computeCheckedState(scopeOf(scope))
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
          const resolved = scopeOf(scope)
          const next: RowSelectionState = {}
          for (const row of scopeRows(table, resolved)) next[row.id] = true
          table.setRowSelection(next)
          table.setRowSelectAll(resolved)
        },
      },
      table_clearRowSelection: {
        fn: () => {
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
        fn: () => computeModel(table.atoms.rowSelectAll?.get() ?? null),
      },
    })
  },
}
