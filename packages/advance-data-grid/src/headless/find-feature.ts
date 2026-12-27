import {
  assignPrototypeAPIs,
  assignTableAPIs,
  makeStateUpdater,
  type Cell,
  type Column,
  type OnChangeFn,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import { getShownCell } from "@/headless/group-tree-feature"
import { searchText } from "@/headless/quick-search-feature"
import { isClientPaging } from "@/headless/client-paging-feature"
import { getColumns } from "@/headless/keyboard-navigation-feature"

export interface FindState {
  open: boolean
  query: string
}

export interface FindMatch<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** Index in the rows in display order: top pinned, centre, bottom pinned. */
  rowIndex: number
  /** Index in the visible leaf columns, in display order. */
  columnIndex: number
  cell: Cell<TFeatures, TData, unknown>
}

export interface TableState_Find {
  find: FindState
}

export interface TableOptions_Find {
  /** Ctrl/Cmd+F opens find; true when omitted. */
  enableFind?: boolean
  onFindChange?: OnChangeFn<FindState>
}

export interface Table_Find<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  setFind: (updater: Updater<FindState>) => void
  /** Whether find can open. */
  getCanFind: () => boolean
  /** Whether the find bar is open. */
  getIsFindOpen: () => boolean
  /** Opens the find bar. */
  openFind: () => void
  /** Closes find; its query is kept for the next time it opens. */
  closeFind: () => void
  /** Sets the text to find. */
  setFindQuery: (query: string) => void
  /** Cells showing the query while find is open, in display order (row by row). */
  getFindMatches: () => FindMatch<TFeatures, TData>[]
  /** Index of the Focused Cell in `getFindMatches()`, or -1. */
  getFindMatchIndex: () => number
  /** Makes the next match after the Focused Cell the Focused Cell, wrapping at the end. */
  findNext: () => FindMatch<TFeatures, TData> | undefined
  /** Makes the match before the Focused Cell the Focused Cell, wrapping at the start. */
  findPrevious: () => FindMatch<TFeatures, TData> | undefined
}

export interface Cell_Find {
  /** `"active"` for the match that is the Focused Cell, `"match"` for other matches. */
  getFindMatch: () => "active" | "match" | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    findFeature: TableFeature
  }
  interface TableState_FeatureMap {
    findFeature: TableState_Find
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    findFeature: TableOptions_Find
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    findFeature: Table_Find<TFeatures, TData>
  }
  interface Cell_FeatureMap {
    findFeature: Cell_Find
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyCell = Cell<TableFeatures, RowData, unknown>
type AnyRow = Row<TableFeatures, RowData>
type AnyColumn = Column<TableFeatures, RowData, unknown>
type AnyMatch = FindMatch<TableFeatures, RowData>

type FindTable = {
  options: TableOptions_Find & {
    locale?: unknown
    dataTypes?: unknown
    columns?: unknown
    text?: unknown
  }
  atoms: { find?: { get: () => FindState } }
  getRowModel: () => { rows: AnyRow[] }
  getRowsInDisplayOrder: () => AnyRow[]
  getTopRows?: () => AnyRow[]
  getCenterRows?: () => AnyRow[]
  getBottomRows?: () => AnyRow[]
  getVisibleLeafColumns: () => AnyColumn[]
  getAllLeafColumns: () => AnyColumn[]
  getCellSelectionColumnIndexes: () => Record<string, number>
  getGroupTreeColumnId?: () => string | undefined
  getFocusedCell: () => AnyCell | undefined
  getFocusPosition?: () => { cell: AnyCell } | undefined
  setFocusedCell: (rowId: string, columnId: string) => void
  getColumn: (id: string) => AnyColumn | undefined
  setFind: (updater: Updater<FindState>) => void
}

// The tab stop: the Focused Cell, or the first cell before one is chosen.
const focusedCell = (
  table: Pick<FindTable, "getFocusedCell" | "getFocusPosition">
) => table.getFocusPosition?.()?.cell ?? table.getFocusedCell()

const closedFind: FindState = { open: false, query: "" }

const findState = (table: FindTable) => table.atoms.find?.get() ?? closedFind

// Recomputes only when one of the inputs changes identity.
function memoize<TResult>(deps: () => unknown[], compute: () => TResult) {
  let last: { deps: unknown[]; result: TResult } | undefined
  return () => {
    const next = deps()
    if (last && next.every((dep, i) => Object.is(dep, last?.deps[i]))) {
      return last.result
    }
    last = { deps: next, result: compute() }
    return last.result
  }
}

// What the cell draws: group rows show only their grouped cell, placeholders show nothing.
function isShown(cell: AnyCell) {
  const shown = cell as AnyCell & {
    getIsPlaceholder?: () => boolean
    getIsGrouped?: () => boolean
  }
  const row = cell.row as AnyRow & { getIsGrouped?: () => boolean }
  if (shown.getIsPlaceholder?.()) return false
  return !row.getIsGrouped?.() || !!shown.getIsGrouped?.()
}

function createMatcher(table: FindTable) {
  const inputs = () => {
    const { open, query } = findState(table)
    const { locale, dataTypes, columns, text } = table.options
    const paged = isClientPaging(table)
    return [
      open,
      query,
      paged && table.getRowsInDisplayOrder(),
      table.getTopRows?.(),
      table.getCenterRows?.() ?? table.getRowModel().rows,
      table.getBottomRows?.(),
      table.getVisibleLeafColumns(),
      table.getGroupTreeColumnId?.(),
      table.getCellSelectionColumnIndexes(),
      locale,
      dataTypes,
      columns,
      text,
    ]
  }
  return memoize(inputs, () => {
    const { open, query } = findState(table)
    const needle = query.toLocaleLowerCase()
    const matches: AnyMatch[] = []
    if (!open || !needle) return { matches, rows: [], columns: [] }
    // find looks through every page
    const rows = isClientPaging(table)
      ? table.getRowsInDisplayOrder()
      : [
          ...(table.getTopRows?.() ?? []),
          ...(table.getCenterRows?.() ?? table.getRowModel().rows),
          ...(table.getBottomRows?.() ?? []),
        ]
    const columns = getColumns(table)
    rows.forEach((row, rowIndex) => {
      columns.forEach((column, columnIndex) => {
        const cell = row.getAllCellsByColumnId()[column.id]
        const shownId = getShownCell(cell)?.column.id ?? column.id
        if (!searchText(table, row, shownId).includes(needle)) return
        if (cell && isShown(cell)) matches.push({ rowIndex, columnIndex, cell })
      })
    })
    return { matches, rows, columns }
  })
}

const idSets = new WeakMap<AnyMatch[], Set<string>>()

function matchIds(matches: AnyMatch[]) {
  let ids = idSets.get(matches)
  if (!ids) {
    ids = new Set(matches.map((item) => item.cell.id))
    idSets.set(matches, ids)
  }
  return ids
}

export const findFeature: TableFeature = {
  getInitialState: (initialState) => ({
    find: closedFind,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onFindChange: makeStateUpdater("find", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as FindTable
    const match = createMatcher(table)
    // The matches just before and after the Focused Cell, in display order.
    const around = () => {
      const { matches, rows, columns } = match()
      const focused = focusedCell(table)
      const rowIndex = focused
        ? rows.findIndex((row) => row.id === focused.row.id)
        : -1
      const columnIndex = focused
        ? columns.findIndex((column) => column.id === focused.column.id)
        : -1
      if (rowIndex < 0 || columnIndex < 0) {
        return { before: matches.length - 1, after: 0 }
      }
      const key = (item: { rowIndex: number; columnIndex: number }) =>
        item.rowIndex * columns.length + item.columnIndex
      const at = key({ rowIndex, columnIndex })
      let after = matches.findIndex((item) => key(item) > at)
      if (after < 0) after = matches.length
      const before =
        matches[after - 1]?.cell.id === focused?.id ? after - 2 : after - 1
      return { before, after }
    }
    const focusMatch = (index: number) => {
      const { matches } = match()
      if (!matches.length) return undefined
      const target = matches[(index + matches.length) % matches.length]!
      table.setFocusedCell(target.cell.row.id, target.cell.column.id)
      return target
    }
    assignTableAPIs("findFeature", anyTable, {
      table_setFind: {
        fn: (updater: Updater<FindState>) =>
          table.options.onFindChange?.(updater),
      },
      table_getCanFind: { fn: () => table.options.enableFind !== false },
      table_getIsFindOpen: { fn: () => findState(table).open },
      table_openFind: {
        fn: () => {
          if (table.options.enableFind === false) return
          table.setFind((old) => (old.open ? old : { ...old, open: true }))
        },
      },
      table_closeFind: {
        fn: () =>
          table.setFind((old) => (old.open ? { ...old, open: false } : old)),
      },
      table_setFindQuery: {
        fn: (query: string) =>
          table.setFind((old) =>
            old.query === query ? old : { ...old, query }
          ),
      },
      table_getFindMatches: { fn: () => match().matches },
      table_getFindMatchIndex: {
        fn: () => {
          const focused = focusedCell(table)
          const { matches } = match()
          if (!focused || !matchIds(matches).has(focused.id)) return -1
          return matches.findIndex((item) => item.cell.id === focused.id)
        },
      },
      table_findNext: { fn: () => focusMatch(around().after) },
      table_findPrevious: { fn: () => focusMatch(around().before) },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("findFeature", prototype, table, {
      cell_getFindMatch: {
        fn: (cell) => {
          const grid = cell.table as unknown as {
            getFindMatches: () => AnyMatch[]
            getFocusedCell: () => AnyCell | undefined
            getFocusPosition?: () => { cell: AnyCell } | undefined
          }
          // every cell asks this while scrolling, and the matches depend on the whole row model
          const { open, query } = findState(cell.table as unknown as FindTable)
          if (!open || !query) return undefined
          if (!matchIds(grid.getFindMatches()).has(cell.id)) return undefined
          return focusedCell(grid)?.id === cell.id ? "active" : "match"
        },
      },
    })
  },
}
