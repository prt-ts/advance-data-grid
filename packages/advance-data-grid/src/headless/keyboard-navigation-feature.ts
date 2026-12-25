import {
  assignTableAPIs,
  type Cell,
  type CellSelectionState,
  type Column,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { isClientPaging } from "@/headless/client-paging-feature"

/** Where a key press moves the Focused Cell. `data*` moves jump like Excel's Ctrl+arrow; `nextCell` and `previousCell` go on in the row below or above. */
export type FocusMove =
  | "up"
  | "down"
  | "left"
  | "right"
  | "next"
  | "previous"
  | "nextCell"
  | "previousCell"
  | "rowStart"
  | "rowEnd"
  | "gridStart"
  | "gridEnd"
  | "pageUp"
  | "pageDown"
  | "dataUp"
  | "dataDown"
  | "dataLeft"
  | "dataRight"

export interface FocusKeyEvent {
  key: string
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
}

export interface FocusPosition<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** Index in the rows in display order: top pinned, centre, bottom pinned. */
  rowIndex: number
  /** Index in the visible leaf columns, in display order. */
  columnIndex: number
  cell: Cell<TFeatures, TData, unknown>
}

export interface FocusMoveOptions {
  /** Rows moved by Page Up and Page Down; 10 when omitted. */
  pageSize?: number
}

/** Where Enter goes: along the row, or down the column. */
export type EnterDirection = "row" | "column"

export interface TableOptions_KeyboardNavigation {
  /** Where Enter goes after an edit, and on a cell that can't be edited: `row` (default) to the next cell, `column` to the cell below. Shift+Enter goes back. */
  enterDirection?: EnterDirection
}

export interface Table_KeyboardNavigation<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** The Focused Cell, or the first cell when none is focused or it is no longer shown. */
  getFocusPosition: () => FocusPosition<TFeatures, TData> | undefined
  /** Moves the Focused Cell; `undefined` when the move would leave the row (Tab at its end). */
  moveFocus: (
    move: FocusMove,
    options?: FocusMoveOptions
  ) => FocusPosition<TFeatures, TData> | undefined
  /** The move a key press stands for, or `undefined` when the Grid ignores the key. ArrowLeft/ArrowRight swap in RTL. */
  getFocusMoveForKey: (event: FocusKeyEvent) => FocusMove | undefined
  /** The move Enter makes, or Shift+Enter with `back`; follows `enterDirection`. */
  getEnterMove: (back?: boolean) => FocusMove
}

declare module "@tanstack/table-core" {
  interface Plugins {
    keyboardNavigationFeature: TableFeature
  }
  /* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    keyboardNavigationFeature: TableOptions_KeyboardNavigation
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    keyboardNavigationFeature: Table_KeyboardNavigation<TFeatures, TData>
  }
}

type AnyCell = Cell<TableFeatures, RowData, unknown>
type AnyRow = Row<TableFeatures, RowData>
type AnyColumn = Column<TableFeatures, RowData, unknown>
type AnyPosition = FocusPosition<TableFeatures, RowData>

/** What `getColumns` reads. */
export interface ColumnOrderTable {
  getAllLeafColumns: () => AnyColumn[]
  getVisibleLeafColumns?: () => AnyColumn[]
  getCellSelectionColumnIndexes: () => Record<string, number>
}

export type NavigationTable = ColumnOrderTable & {
  getRowModel: () => { rows: AnyRow[] }
  getTopRows?: () => AnyRow[]
  getCenterRows?: () => AnyRow[]
  getBottomRows?: () => AnyRow[]
  atoms: { cellSelection?: { get: () => CellSelectionState } }
  getFocusedCell: () => AnyCell | undefined
  setFocusedCell: (rowId: string, columnId: string) => void
  getCellSelectionMergeBounds?: () => MergeBounds[]
  getDirection?: () => "ltr" | "rtl"
  options?: TableOptions_KeyboardNavigation
}

// Row indexes are display indexes (`row.getDisplayIndex()`); columns are cell selection column indexes.
interface MergeBounds {
  minRowIndex: number
  maxRowIndex: number
  minColumnIndex: number
  maxColumnIndex: number
}

/** The columns Cell Ranges can cover, in display order: a column's place is its selection index. */
export function getColumns(table: ColumnOrderTable) {
  const indexes = table.getCellSelectionColumnIndexes()
  const columns = (
    table.getVisibleLeafColumns?.() ?? table.getAllLeafColumns()
  ).filter((column) => indexes[column.id] !== undefined)
  return columns.sort((a, b) => indexes[a.id]! - indexes[b.id]!)
}

// Display order, as the Grid draws them: pinned top rows, centre rows, pinned bottom rows.
const displayRows = new WeakMap<
  NavigationTable,
  { top: AnyRow[]; center: AnyRow[]; bottom: AnyRow[]; rows: AnyRow[] }
>()

/** The rows in display order. */
export function getRows(table: NavigationTable) {
  const center = table.getCenterRows?.() ?? table.getRowModel().rows
  const top = table.getTopRows?.() ?? []
  const bottom = table.getBottomRows?.() ?? []
  if (!top.length && !bottom.length) return center
  const cached = displayRows.get(table)
  if (
    cached?.top === top &&
    cached.center === center &&
    cached.bottom === bottom
  ) {
    return cached.rows
  }
  const rows = [...top, ...center, ...bottom]
  displayRows.set(table, { top, center, bottom, rows })
  return rows
}

function rowIndexOf(rows: AnyRow[], row: AnyRow) {
  const index = row.getDisplayIndex()
  if (rows[index]?.id === row.id) return index
  return rows.findIndex((candidate) => candidate.id === row.id)
}

function positionAt(
  rows: AnyRow[],
  columns: AnyColumn[],
  rowIndex: number,
  columnIndex: number
): AnyPosition | undefined {
  const row = rows[rowIndex]
  const column = columns[columnIndex]
  const cell =
    row && column ? row.getAllCellsByColumnId()[column.id] : undefined
  return cell ? { rowIndex, columnIndex, cell } : undefined
}

function getFocusPosition(table: NavigationTable): AnyPosition | undefined {
  const rows = getRows(table)
  const columns = getColumns(table)
  const focused = table.getFocusedCell()
  if (focused) {
    const rowIndex = rowIndexOf(rows, focused.row)
    const columnIndex = columns.findIndex(
      (column) => column.id === focused.column.id
    )
    if (rowIndex >= 0 && columnIndex >= 0) {
      return positionAt(rows, columns, rowIndex, columnIndex)
    }
  }
  // the Focused Cell can be on another page than the Cell Range's corner
  const range = isClientPaging(table)
    ? table.atoms.cellSelection?.get().at(-1)
    : undefined
  const corner =
    range && getCellPosition(table, range.focusRowId, range.focusColumnId, rows)
  return corner ?? positionAt(rows, columns, 0, 0)
}

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === ""

// Excel's Ctrl+arrow: to the end of a run of filled cells, else to the next filled cell, else to the edge.
function dataJump(
  from: number,
  step: 1 | -1,
  count: number,
  emptyAt: (index: number) => boolean
) {
  const inRange = (index: number) => index >= 0 && index < count
  let index = from + step
  if (!inRange(index)) return from
  if (!emptyAt(from) && !emptyAt(index)) {
    while (inRange(index + step) && !emptyAt(index + step)) index += step
    return index
  }
  while (inRange(index + step) && emptyAt(index)) index += step
  return index
}

// The cell at the given ids, in display order; `undefined` when it isn't shown.
export function getCellPosition(
  table: NavigationTable,
  rowId: string,
  columnId: string,
  rows = getRows(table)
): AnyPosition | undefined {
  const row = rows.find((candidate) => candidate.id === rowId)
  const rowIndex = row ? rowIndexOf(rows, row) : -1
  const columnIndex = getColumns(table).findIndex(
    (column) => column.id === columnId
  )
  if (rowIndex < 0 || columnIndex < 0) return undefined
  return positionAt(rows, getColumns(table), rowIndex, columnIndex)
}

function moveFocus(
  table: NavigationTable,
  move: FocusMove,
  options: FocusMoveOptions = {}
): AnyPosition | undefined {
  const current = getFocusPosition(table)
  if (!current) return undefined
  const next = stepFocus(table, current, move, options)
  if (next) table.setFocusedCell(next.cell.row.id, next.cell.column.id)
  return next
}

// Where `move` takes a cell, without moving the Focused Cell.
export function stepFocus(
  table: NavigationTable,
  current: AnyPosition,
  move: FocusMove,
  options: FocusMoveOptions = {},
  rows = getRows(table)
): AnyPosition | undefined {
  const columns = getColumns(table)
  const lastRow = rows.length - 1
  const lastColumn = columns.length - 1
  const pageSize = Math.max(1, options.pageSize ?? 10)
  // past tick boxes and drag handles
  const firstDataColumn = Math.max(
    0,
    columns.findIndex((column) => column.accessorFn)
  )
  let { rowIndex, columnIndex } = current

  // A merged cell is one stop: leave it from its far edge, land on its top-left anchor.
  const merges = table.getCellSelectionMergeBounds?.() ?? []
  const displayIndexOf = (index: number) => rows[index]?.getDisplayIndex() ?? -1
  const rowIndexAt = (displayIndex: number) =>
    displayIndexOf(displayIndex) === displayIndex
      ? displayIndex
      : rows.findIndex((row) => row.getDisplayIndex() === displayIndex)
  const mergeAt = (row: number, column: number) => {
    const display = displayIndexOf(row)
    return merges.find(
      (merge) =>
        display >= merge.minRowIndex &&
        display <= merge.maxRowIndex &&
        column >= merge.minColumnIndex &&
        column <= merge.maxColumnIndex
    )
  }
  const from = merges.length ? mergeAt(rowIndex, columnIndex) : undefined
  if (from) {
    if (move === "down" || move === "pageDown") {
      rowIndex = Math.max(rowIndex, rowIndexAt(from.maxRowIndex))
    } else if (move === "up" || move === "pageUp") {
      const top = rowIndexAt(from.minRowIndex)
      if (top >= 0) rowIndex = top
    } else if (move === "right" || move === "next" || move === "nextCell") {
      columnIndex = from.maxColumnIndex
    } else if (
      move === "left" ||
      move === "previous" ||
      move === "previousCell"
    ) {
      columnIndex = from.minColumnIndex
    }
  }

  const rowEmpty = (index: number) =>
    isEmpty(rows[index]?.getValue(columns[columnIndex]!.id))
  const columnEmpty = (index: number) =>
    isEmpty(rows[rowIndex]!.getValue(columns[index]!.id))

  switch (move) {
    case "up":
      rowIndex = Math.max(0, rowIndex - 1)
      break
    case "down":
      rowIndex = Math.min(lastRow, rowIndex + 1)
      break
    case "left":
      columnIndex = Math.max(0, columnIndex - 1)
      break
    case "right":
      columnIndex = Math.min(lastColumn, columnIndex + 1)
      break
    case "next":
      if (columnIndex === lastColumn) return undefined
      columnIndex += 1
      break
    case "previous":
      if (columnIndex === 0) return undefined
      columnIndex -= 1
      break
    case "nextCell":
      if (columnIndex < lastColumn) columnIndex += 1
      else if (rowIndex < lastRow) {
        rowIndex += 1
        columnIndex = firstDataColumn
      } else return undefined
      break
    case "previousCell":
      if (columnIndex > firstDataColumn) columnIndex -= 1
      else if (rowIndex > 0) {
        rowIndex -= 1
        columnIndex = lastColumn
      } else return undefined
      break
    case "rowStart":
      columnIndex = 0
      break
    case "rowEnd":
      columnIndex = lastColumn
      break
    case "gridStart":
      rowIndex = 0
      columnIndex = 0
      break
    case "gridEnd":
      rowIndex = lastRow
      columnIndex = lastColumn
      break
    case "pageUp":
      rowIndex = Math.max(0, rowIndex - pageSize)
      break
    case "pageDown":
      rowIndex = Math.min(lastRow, rowIndex + pageSize)
      break
    case "dataUp":
      rowIndex = dataJump(rowIndex, -1, rows.length, rowEmpty)
      break
    case "dataDown":
      rowIndex = dataJump(rowIndex, 1, rows.length, rowEmpty)
      break
    case "dataLeft":
      columnIndex = dataJump(columnIndex, -1, columns.length, columnEmpty)
      break
    case "dataRight":
      columnIndex = dataJump(columnIndex, 1, columns.length, columnEmpty)
      break
  }

  const to = merges.length ? mergeAt(rowIndex, columnIndex) : undefined
  if (to) {
    const anchorRow = rowIndexAt(to.minRowIndex)
    if (anchorRow >= 0) rowIndex = anchorRow
    columnIndex = to.minColumnIndex
  }

  return positionAt(rows, columns, rowIndex, columnIndex)
}

const arrowMoves: Record<string, [FocusMove, FocusMove]> = {
  ArrowUp: ["up", "dataUp"],
  ArrowDown: ["down", "dataDown"],
  ArrowLeft: ["left", "dataLeft"],
  ArrowRight: ["right", "dataRight"],
  Home: ["rowStart", "gridStart"],
  End: ["rowEnd", "gridEnd"],
}

const rtlKeys: Record<string, string> = {
  ArrowLeft: "ArrowRight",
  ArrowRight: "ArrowLeft",
}

function getFocusMoveForKey(
  table: NavigationTable,
  event: FocusKeyEvent
): FocusMove | undefined {
  const primary = event.ctrlKey || event.metaKey
  if (event.altKey) return undefined
  if (event.key === "Tab") {
    if (primary) return undefined
    return event.shiftKey ? "previous" : "next"
  }
  // Shift+keys extend Cell Ranges.
  if (event.shiftKey) return undefined
  const key =
    table.getDirection?.() === "rtl"
      ? (rtlKeys[event.key] ?? event.key)
      : event.key
  const moves = arrowMoves[key]
  if (moves) return moves[primary ? 1 : 0]
  if (primary) return undefined
  if (event.key === "PageUp") return "pageUp"
  if (event.key === "PageDown") return "pageDown"
  return undefined
}

export const keyboardNavigationFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const navigation = table as unknown as NavigationTable
    assignTableAPIs("keyboardNavigationFeature", table, {
      table_getFocusPosition: { fn: () => getFocusPosition(navigation) },
      table_moveFocus: {
        fn: (move: FocusMove, options?: FocusMoveOptions) =>
          moveFocus(navigation, move, options),
      },
      table_getFocusMoveForKey: {
        fn: (event: FocusKeyEvent) => getFocusMoveForKey(navigation, event),
      },
      table_getEnterMove: {
        fn: (back?: boolean): FocusMove =>
          navigation.options?.enterDirection === "column"
            ? back
              ? "up"
              : "down"
            : back
              ? "previousCell"
              : "nextCell",
      },
    })
  },
}
