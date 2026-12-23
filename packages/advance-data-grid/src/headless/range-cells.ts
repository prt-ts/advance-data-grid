import type {
  Cell,
  CellSelectionBounds,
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
import { sameValue } from "@/headless/same-value"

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

/** The bounds of the given Cell Ranges instead of the Grid's own selection. */
export function getBoundsOf(
  anyTable: unknown,
  cellSelection: CellSelectionState
): CellSelectionBounds[] {
  const table = anyTable as { atoms: object }
  const atoms = { ...table.atoms, cellSelection: { get: () => cellSelection } }
  return table_getCellSelectionBounds(
    Object.create(table, { atoms: { value: atoms } }) as BoundsTable
  )
}

/** Whether paste and fill may write the cell; an `editable` column needs no Cell Editor for them. */
export function canWriteCell(cell: AnyCell) {
  const { column, row } = cell
  const optional = cell as OptionalCell
  if (!column.accessorFn) return false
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
    if (sameValue(oldValue, value)) continue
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
