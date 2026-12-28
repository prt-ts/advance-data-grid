import type {
  Cell,
  CellSelectionBounds,
  CellSelectionRange,
  CellSelectionState,
  Column,
  Row,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"
import { table_getCellSelectionBounds } from "@tanstack/react-table/static-functions"

import type {
  CellChange,
  EditSource,
  EditTransaction,
} from "@/headless/cell-editing-feature"
import {
  getColumns,
  type ColumnOrderTable,
} from "@/headless/keyboard-navigation-feature"
import { getEmptyValue, sameCellValue } from "@/headless/cell-values"
import { isRowNavigation } from "@/headless/row-navigation-feature"

type AnyRow = Row<TableFeatures, RowData>
type AnyColumn = Column<TableFeatures, RowData, unknown>
type AnyCell = Cell<TableFeatures, RowData, unknown>

// methods of features a consumer may leave out
interface OptionalCell {
  getCanEdit?: () => boolean
  getIsCovered?: () => boolean
  getIsPlaceholder?: () => boolean
}

type RangeCellsTable = ColumnOrderTable & {
  getRowsInDisplayOrder: () => AnyRow[]
}

/** The Grid's cells by display position, the indexes Cell Range bounds use. */
export interface RangeCells {
  rows: AnyRow[]
  columns: AnyColumn[]
  cellAt: (rowIndex: number, columnIndex: number) => AnyCell | undefined
  /** Like `cellAt`, without the cells hidden under a merged cell. */
  shownCellAt: (rowIndex: number, columnIndex: number) => AnyCell | undefined
}

export function getRangeCells(anyTable: unknown): RangeCells {
  const table = anyTable as RangeCellsTable
  const rows = table.getRowsInDisplayOrder()
  const columns = getColumns(table)
  const cellAt = (rowIndex: number, columnIndex: number) => {
    const column = columns[columnIndex]
    // rows of a Server Row Model are holes until loaded
    return column && rows[rowIndex]?.getAllCellsByColumnId()[column.id]
  }
  return {
    rows,
    columns,
    cellAt,
    shownCellAt: (rowIndex, columnIndex) => {
      const cell = cellAt(rowIndex, columnIndex)
      return (cell as OptionalCell | undefined)?.getIsCovered?.()
        ? undefined
        : cell
    },
  }
}

type BoundsTable = Parameters<typeof table_getCellSelectionBounds>[0]

/** Whether the range covers its columns' full height: until its free corner leaves the anchor's row. */
export const isWholeColumns = (range: CellSelectionRange) =>
  !!range.wholeColumns && range.anchorRowId === range.focusRowId

/** Indexes of the first and last loaded row; `undefined` when none is. */
export function getLoadedRowSpan(rows: AnyRow[]) {
  let first = 0
  let last = rows.length - 1
  while (first <= last && rows[first] === undefined) first++
  while (last >= first && rows[last] === undefined) last--
  return first <= last ? { first, last } : undefined
}

// the bounds are worked out from row ids, so whole columns run from the first to the last loaded row
function resolveWholeColumns(ranges: CellSelectionState, rows: AnyRow[]) {
  if (!ranges.some(isWholeColumns)) return ranges
  const loaded = getLoadedRowSpan(rows)
  if (!loaded) return ranges.filter((range) => !isWholeColumns(range))
  const first = rows[loaded.first]!
  const last = rows[loaded.last]!
  return ranges.map((range) =>
    isWholeColumns(range)
      ? { ...range, anchorRowId: first.id, focusRowId: last.id }
      : range
  )
}

/** False for columns of controls, like drag handles and checkboxes: they take focus but no Cell Range. */
export const allowsCellRange = (column: AnyColumn) =>
  (column.columnDef as { enableCellSelection?: boolean })
    .enableCellSelection !== false

/** Cuts the columns that allow no Cell Range off both sides. */
export function trimBounds(anyTable: unknown, bounds: CellSelectionBounds[]) {
  if (!bounds.length) return bounds
  const columns = getColumns(anyTable as RangeCellsTable)
  if (columns.every(allowsCellRange)) return bounds
  const allowed = (index: number) => {
    const column = columns[index]
    return !column || allowsCellRange(column)
  }
  return bounds.flatMap((bound) => {
    let { minColumnIndex, maxColumnIndex } = bound
    while (minColumnIndex <= maxColumnIndex && !allowed(minColumnIndex)) {
      minColumnIndex++
    }
    while (maxColumnIndex >= minColumnIndex && !allowed(maxColumnIndex)) {
      maxColumnIndex--
    }
    return minColumnIndex <= maxColumnIndex
      ? [{ ...bound, minColumnIndex, maxColumnIndex }]
      : []
  })
}

/** The bounds of the given Cell Ranges instead of the Grid's own selection. */
export function getBoundsOf(
  anyTable: unknown,
  cellSelection: CellSelectionState
): CellSelectionBounds[] {
  const table = anyTable as RangeCellsTable & { atoms: object }
  const ranges = resolveWholeColumns(
    cellSelection,
    table.getRowsInDisplayOrder()
  )
  const atoms = { ...table.atoms, cellSelection: { get: () => ranges } }
  return trimBounds(
    table,
    table_getCellSelectionBounds(
      Object.create(table, { atoms: { value: atoms } }) as BoundsTable
    )
  )
}

/** Whether paste and fill may write the cell; an `editable` column needs no Cell Editor for them. */
export function canWriteCell(cell: AnyCell) {
  const { column, row } = cell
  const optional = cell as OptionalCell
  if (!column.accessorFn || isRowNavigation(cell.table)) return false
  const { getCellEditor } = column as { getCellEditor?: () => unknown }
  if (getCellEditor?.call(column)) return !!optional.getCanEdit?.()
  if (row.getIsGrouped?.() || optional.getIsPlaceholder?.()) return false
  const { editable } = column.columnDef as { editable?: unknown }
  return typeof editable === "function" ? !!editable(cell) : !!editable
}

export interface CellWrite {
  cell: AnyCell
  value: unknown
}

/** What Delete and cut write: nothing for cells that can't be written or must always have a value. */
export function getClearWrites(cells: AnyCell[]): CellWrite[] {
  return cells
    .filter(
      (cell) =>
        canWriteCell(cell) &&
        (cell.column.columnDef as { editorClearable?: boolean })
          .editorClearable !== false
    )
    .map((cell) => ({ cell, value: getEmptyValue(cell) }))
}

/** Writes the values as one Edit Transaction, leaving out unchanged ones; `undefined` when nothing changes. */
export function writeCells(
  anyTable: unknown,
  source: EditSource,
  writes: CellWrite[]
): EditTransaction | undefined {
  const table = anyTable as {
    applyEditTransaction: (transaction: EditTransaction) => EditTransaction
  }
  const changes: CellChange[] = []
  for (const { cell, value } of writes) {
    const oldValue = cell.getValue()
    if (sameCellValue(oldValue, value)) continue
    changes.push({
      rowId: cell.row.id,
      columnId: cell.column.id,
      oldValue,
      newValue: value,
    })
  }
  return changes.length
    ? table.applyEditTransaction({ source, changes })
    : undefined
}

/** The shown, loaded, selectable cells of every Cell Range; the Focused Cell counts as one. */
export function getSelectedCells(anyTable: unknown): AnyCell[] {
  const table = anyTable as {
    getCellSelectionBounds: () => CellSelectionBounds[]
  }
  const cells = getRangeCells(table)
  const selected: AnyCell[] = []
  for (const bound of table.getCellSelectionBounds()) {
    for (let r = bound.minRowIndex; r <= bound.maxRowIndex; r++) {
      for (let c = bound.minColumnIndex; c <= bound.maxColumnIndex; c++) {
        const cell = cells.shownCellAt(r, c)
        if (cell?.getCanSelect()) selected.push(cell)
      }
    }
  }
  return selected
}
