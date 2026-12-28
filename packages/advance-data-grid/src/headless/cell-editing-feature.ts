import {
  assignPrototypeAPIs,
  assignTableAPIs,
  makeStateUpdater,
  type Cell,
  type CellData,
  type OnChangeFn,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"
import type { ComponentType, ReactNode } from "react"

import type { DataGridFeatures } from "@/headless/features"
import { applyEdits, editCell } from "@/headless/grid-edits"
import { isSameKind } from "@/headless/cell-values"
import { isRowNavigation } from "@/headless/row-navigation-feature"
import {
  canWriteCell,
  getSelectedCells,
  writeCells,
} from "@/headless/range-cells"

/** What made an Edit Transaction. */
export type EditSource =
  "edit" | "paste" | "fill" | "cut" | "clear" | "undo" | "redo"

export interface CellChange {
  rowId: string
  columnId: string
  oldValue: unknown
  newValue: unknown
}

/** Every value change from one user action. */
export interface EditTransaction {
  source: EditSource
  changes: CellChange[]
}

/** The cell whose Cell Editor is open. `startKey` is the typed character that started it. */
export interface EditingCellState {
  rowId: string
  columnId: string
  startKey?: string
}

/** Where the Focused Cell goes after a save. */
export type CellEditMove = "down" | "up" | "next" | "previous"

export interface CellEditorSaveOptions {
  /** The value to save; the last value passed to `onValueChange` when omitted. */
  value?: unknown
  move?: CellEditMove
}

export interface CellEditorProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
  TValue extends CellData = CellData,
> {
  cell: Cell<TFeatures, TData, TValue>
  /** The value when the edit started. */
  value: TValue
  /** The printable key that started the edit: it replaces the value. */
  startKey?: string
  /** Accessible name for the editor's input. */
  label: string
  /** Whether the editor should take focus; in Row Editing Mode only the active cell's editor does. */
  active: boolean
  /** Reports the edited value; Enter and Tab save it, Escape drops it. */
  onValueChange: (value: unknown) => void
  save: (options?: CellEditorSaveOptions) => void
  cancel: () => void
}

export interface CellEditor<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
  TValue extends CellData = CellData,
> {
  component: ComponentType<CellEditorProps<TFeatures, TData, TValue>>
  /** For editors that change the value in place (checkbox, switch): the cell always shows `component`, Space saves `toggle(value)`. */
  toggle?: (value: TValue) => unknown
  /** The value is a list: Delete then empties it to `[]`, and pasted text is split at commas. */
  multiple?: boolean
  /** `"popup"` opens the editor next to the cell, for editors that need room; inside the cell when omitted. */
  placement?: "cell" | "popup"
  /** Shows in the cell beside the value, for `"popup"` editors, e.g. an arrow or a calendar. */
  icon?: ReactNode
}

/** A choice for the select and multi-select Cell Editors: a value, or a value with its label. */
export type CellEditorOption =
  string | number | boolean | { value: unknown; label?: string }

export interface ColumnDef_CellEditing<
  TFeatures extends TableFeatures,
  TData extends RowData,
  TValue extends CellData,
> {
  /** Whether the column's cells can be edited; a function decides per cell. Off when omitted. */
  editable?: boolean | ((cell: Cell<TFeatures, TData, TValue>) => boolean)
  /** A Cell Editor, or one by name (built-in or from `cellEditors`); the data type's editor when omitted. */
  cellEditor?: string | CellEditor<TFeatures, TData, TValue>
  /** Choices the `"select"` and `"multiSelect"` Cell Editors offer. */
  editorOptions?: readonly CellEditorOption[]
  /** Replaces the icon of the column's popup editor, e.g. the arrow of a dropdown; `false` hides it. */
  editorIcon?: ReactNode
  /** Whether the option lists end with "Clear selection". On when omitted. */
  editorClearable?: boolean
  /** Shows in the Cell Editor's empty input, for the built-in editors that take typing; a function decides per cell. */
  editorPlaceholder?:
    string | ((cell: Cell<TFeatures, TData, TValue>) => string | undefined)
}

export interface TableState_CellEditing {
  editingCell: EditingCellState | null
}

export interface TableOptions_CellEditing<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  /** Cell Editors by name, for columns and data types to name; replaces a built-in editor of the same name. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- an editor may take any value type
  cellEditors?: Record<string, CellEditor<TFeatures, TData, any>>
  /** When cells show the icon of their popup editor: while they are edited (default), or `always`. */
  editorIcons?: "editing" | "always"
  onEditingCellChange?: OnChangeFn<EditingCellState | null>
  /** Receives each Edit Transaction when it is saved; with controlled ownership the host applies it to its rows. */
  onEditTransaction?: (transaction: EditTransaction) => void
}

export interface Table_CellEditing<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  setEditingCell: (updater: Updater<EditingCellState | null>) => void
  /** The cell being edited, if it is still in the rows. */
  getEditingCell: () => Cell<TFeatures, TData, unknown> | undefined
  /** Opens the cell's editor and focuses it; false when the cell can't be edited. */
  startEditing: (
    rowId: string,
    columnId: string,
    options?: { startKey?: string }
  ) => boolean
  /** Saves one cell's value as an Edit Transaction (none when unchanged) without opening its editor; false when it can't be edited. */
  saveCellValue: (rowId: string, columnId: string, value: unknown) => boolean
  /** Saves `value` into the editing cell as one Edit Transaction (none when unchanged) and closes the editor. */
  saveEdit: (value: unknown) => void
  /** Like `saveEdit`, and writes the value to the other editable cells of the Cell Ranges with the same data type, as one undo step. */
  saveEditToCellRange: (value: unknown) => void
  /** Closes the editor and drops its value. */
  cancelEdit: () => void
  /** Applies changes as one undo step and returns them as stored; paste and fill go through here too. */
  applyEditTransaction: (transaction: EditTransaction) => EditTransaction
}

export interface Column_CellEditing<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** The column's Cell Editor or a built-in editor name; `undefined` when its data type has none. */
  getCellEditor: () => string | CellEditor<TFeatures, TData> | undefined
}

export interface Cell_CellEditing {
  getCanEdit: () => boolean
  getIsEditing: () => boolean
  startEditing: (options?: { startKey?: string }) => boolean
}

declare module "@tanstack/table-core" {
  interface Plugins {
    cellEditingFeature: TableFeature
  }
  interface TableState_FeatureMap {
    cellEditingFeature: TableState_CellEditing
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellEditingFeature: TableOptions_CellEditing<TFeatures, TData>
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellEditingFeature: Table_CellEditing<TFeatures, TData>
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    cellEditingFeature: ColumnDef_CellEditing<TFeatures, TData, TValue>
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellEditingFeature: Column_CellEditing<TFeatures, TData>
  }
  interface Cell_FeatureMap {
    cellEditingFeature: Cell_CellEditing
  }
}

type AnyCell = Cell<TableFeatures, RowData, CellData>
type AnyColumnDef = ColumnDef_CellEditing<TableFeatures, RowData, CellData>

interface EditingTable extends Table_CellEditing<TableFeatures, RowData> {
  options: TableOptions_CellEditing & { editMode?: "cell" | "row" }
  atoms: {
    editingCell?: { get: () => EditingCellState | null }
    editingRow?: { get: () => { rowId: string } | null }
  }
  startRowEditing: (rowId: string, columnId?: string) => boolean
  getRow: (
    rowId: string,
    searchAll?: boolean
  ) => { getAllCellsByColumnId: () => Record<string, AnyCell> }
  getFocusedCell: () => AnyCell | undefined
  setFocusedCell: (rowId: string, columnId: string) => void
}

const editingState = (table: EditingTable) =>
  table.atoms.editingCell?.get() ?? null

function findCell(table: EditingTable, rowId: string, columnId: string) {
  try {
    return table.getRow(rowId, true).getAllCellsByColumnId()[columnId]
  } catch {
    return undefined
  }
}

function canEdit(cell: AnyCell) {
  const { column, row } = cell
  if (isRowNavigation(cell.table)) return false
  if (!column.accessorFn || !column.getCellEditor()) return false
  if (row.getIsGrouped?.() || cell.getIsPlaceholder?.()) return false
  const editable = (column.columnDef as AnyColumnDef).editable
  return typeof editable === "function" ? editable(cell) : !!editable
}

/** Writes each change into a copy of its row, by column id (fits `accessorKey` columns). */
export function applyEditTransactionToRows<TData extends RowData>(
  rows: TData[],
  transaction: EditTransaction,
  getRowId: (row: TData, index: number) => string = (_, index) => String(index)
): TData[] {
  const byRow = new Map<string, CellChange[]>()
  for (const change of transaction.changes) {
    byRow.set(change.rowId, [...(byRow.get(change.rowId) ?? []), change])
  }
  return rows.map((row, index) => {
    const changes = byRow.get(getRowId(row, index))
    if (!changes) return row
    const next = { ...(row as Record<string, unknown>) }
    for (const change of changes) next[change.columnId] = change.newValue
    return next as TData
  })
}

export const cellEditingFeature: TableFeature = {
  getInitialState: (initialState) => ({
    editingCell: null,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onEditingCellChange: makeStateUpdater("editingCell", table),
    // Edits replace `data`: keep the Focused Cell.
    autoResetCellSelection: false,
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as EditingTable
    const close = () => table.setEditingCell(null)
    assignTableAPIs("cellEditingFeature", anyTable, {
      table_setEditingCell: {
        fn: (updater: Updater<EditingCellState | null>) =>
          table.options.onEditingCellChange?.(updater),
      },
      table_getEditingCell: {
        fn: () => {
          const state = editingState(table)
          return state
            ? findCell(table, state.rowId, state.columnId)
            : undefined
        },
      },
      table_startEditing: {
        fn: (
          rowId: string,
          columnId: string,
          options: { startKey?: string } = {}
        ) => {
          const cell = findCell(table, rowId, columnId)
          if (!cell?.getCanEdit()) return false
          if (
            table.options.editMode === "row" &&
            !table.startRowEditing(rowId, columnId)
          ) {
            return false
          }
          if (table.getFocusedCell()?.id !== cell.id) {
            table.setFocusedCell(rowId, columnId)
          }
          table.setEditingCell({ rowId, columnId, ...options })
          return true
        },
      },
      table_saveEdit: {
        fn: (value: unknown) => {
          const cell = table.getEditingCell()
          close()
          if (cell && !isRowNavigation(table)) editCell(table, cell, value)
        },
      },
      table_saveEditToCellRange: {
        fn: (value: unknown) => {
          const cell = table.getEditingCell()
          close()
          if (!cell || isRowNavigation(table)) return
          const others = getSelectedCells(table).filter(
            (other) =>
              other.id !== cell.id &&
              isSameKind(other, cell) &&
              canWriteCell(other)
          )
          writeCells(
            table,
            "edit",
            [cell, ...(others as AnyCell[])].map((target) => ({
              cell: target,
              value:
                (
                  target as { toStoredValue?: (value: unknown) => unknown }
                ).toStoredValue?.(value) ?? value,
            }))
          )
        },
      },
      table_saveCellValue: {
        fn: (rowId: string, columnId: string, value: unknown) => {
          const cell = findCell(table, rowId, columnId)
          if (!cell?.getCanEdit()) return false
          editCell(table, cell, value)
          return true
        },
      },
      table_cancelEdit: { fn: close },
      table_applyEditTransaction: {
        fn: (transaction: EditTransaction) => applyEdits(table, transaction),
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellEditingFeature", prototype, table, {
      column_getCellEditor: {
        fn: (column) =>
          (column.columnDef as AnyColumnDef).cellEditor ??
          (
            column as unknown as {
              getDataTypeDefinition: () => { cellEditor?: string }
            }
          ).getDataTypeDefinition().cellEditor,
      },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellEditingFeature", prototype, table, {
      cell_getCanEdit: { fn: (cell) => canEdit(cell as unknown as AnyCell) },
      cell_getIsEditing: {
        fn: (cell) => {
          const table = cell.table as unknown as EditingTable
          if (isRowNavigation(table)) return false
          const state = editingState(table)
          if (table.atoms.editingRow?.get()?.rowId === cell.row.id) {
            return canEdit(cell as unknown as AnyCell)
          }
          return (
            state?.rowId === cell.row.id && state?.columnId === cell.column.id
          )
        },
      },
      cell_startEditing: {
        fn: (cell, options?: { startKey?: string }) =>
          (cell.table as unknown as EditingTable).startEditing(
            cell.row.id,
            cell.column.id,
            options
          ),
      },
    })
  },
}

/** Props of a Cell Editor for this Grid's rows. */
export type GridCellEditorProps<
  TData extends RowData,
  TValue extends CellData = CellData,
> = CellEditorProps<DataGridFeatures, TData, TValue>

export type GridCellEditor<
  TData extends RowData,
  TValue extends CellData = CellData,
> = CellEditor<DataGridFeatures, TData, TValue>
