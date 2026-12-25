import {
  assignPrototypeAPIs,
  assignTableAPIs,
  makeStateUpdater,
  type OnChangeFn,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type { CellChange } from "@/headless/cell-editing-feature"
import type { CellValidationResult } from "@/headless/edit-draft-feature"
import {
  cancelRowEdit,
  saveRowEdit,
  startRowEdit,
  type RowDraftSnapshot,
} from "@/headless/grid-edits"
import {
  getRows,
  type NavigationTable,
} from "@/headless/keyboard-navigation-feature"

/** `cell` edits one cell at a time; `row` opens every editable cell of the row and saves the row at once. */
export type EditMode = "cell" | "row"

export interface RowValidationContext {
  rowId: string
  /** The row's unsaved changes. */
  changes: CellChange[]
}

/** Checks a whole row (with its Draft values) before it is saved; return an error message to block the save. */
export type RowValidator<TData extends RowData = RowData> = (
  row: TData,
  context: RowValidationContext
) => CellValidationResult

export interface EditingRowState {
  rowId: string
  /** The row validator's error from the last save attempt. */
  error?: string
  /** The row's part of the Draft when the edit started; cancelling restores it. */
  start: RowDraftSnapshot
}

export interface TableState_RowEditing {
  editingRow: EditingRowState | null
}

export interface TableOptions_RowEditing<TData extends RowData = RowData> {
  /** `cell` (default) or `row`: Row Editing Mode. */
  editMode?: EditMode
  /** Row Editing Mode: checked on save after every cell is valid. */
  validateRow?: RowValidator<TData>
  onEditingRowChange?: OnChangeFn<EditingRowState | null>
}

export interface Table_RowEditing {
  setEditingRow: (updater: Updater<EditingRowState | null>) => void
  /** Opens editors for every editable cell of the row; saves the row being edited first. */
  startRowEditing: (rowId: string, columnId?: string) => boolean
  /** Saves the editing row as one Edit Transaction; false while a cell or the row rule blocks it. */
  saveRowEdit: () => boolean
  /** Saves the editing row, then opens the next row that can be edited, at its first editable cell; false while something blocks the save. */
  editNextRow: () => boolean
  /** Closes the row's editors and restores the row. */
  cancelRowEdit: () => void
  /** Id of the row being edited in row edit mode. */
  getEditingRowId: () => string | undefined
  /** The row validator's error for the editing row. */
  getRowEditError: () => string | undefined
}

export interface Row_RowEditing {
  getIsEditing: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    rowEditingFeature: TableFeature
  }
  interface TableState_FeatureMap {
    rowEditingFeature: TableState_RowEditing
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowEditingFeature: TableOptions_RowEditing<TData>
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowEditingFeature: Table_RowEditing
  }
  interface Row_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowEditingFeature: Row_RowEditing
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface EditableCell {
  row: { id: string }
  column: { id: string }
  getCanEdit: () => boolean
}

interface RowEditingTable extends Table_RowEditing {
  startEditing: (rowId: string, columnId: string) => boolean
  options: TableOptions_RowEditing
  atoms: { editingRow?: { get: () => EditingRowState | null } }
}

const editingRowOf = (table: RowEditingTable) =>
  table.atoms.editingRow?.get() ?? null

function editNextRow(table: RowEditingTable) {
  const rows = getRows(table as unknown as NavigationTable)
  const rowId = editingRowOf(table)?.rowId
  let next: EditableCell | undefined
  // found first: the save may sort the row elsewhere
  for (
    let index = rows.findIndex((row) => row?.id === rowId) + 1;
    index > 0 && index < rows.length && !next;
    index++
  ) {
    next = (
      rows[index]?.getVisibleCells() as unknown as EditableCell[] | undefined
    )?.find((cell) => cell.getCanEdit())
  }
  if (!saveRowEdit(table)) return false
  if (next) table.startEditing(next.row.id, next.column.id)
  return true
}

export const rowEditingFeature: TableFeature = {
  getInitialState: (initialState) => ({
    editingRow: null,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onEditingRowChange: makeStateUpdater("editingRow", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as RowEditingTable
    assignTableAPIs("rowEditingFeature", anyTable, {
      table_setEditingRow: {
        fn: (updater: Updater<EditingRowState | null>) =>
          table.options.onEditingRowChange?.(updater),
      },
      table_startRowEditing: {
        fn: (rowId: string) => startRowEdit(table, rowId),
      },
      table_saveRowEdit: { fn: () => saveRowEdit(table) },
      table_editNextRow: { fn: () => editNextRow(table) },
      table_cancelRowEdit: { fn: () => cancelRowEdit(table) },
      table_getEditingRowId: { fn: () => editingRowOf(table)?.rowId },
      table_getRowEditError: { fn: () => editingRowOf(table)?.error },
    })
  },
  assignRowPrototype: (prototype, table) => {
    assignPrototypeAPIs("rowEditingFeature", prototype, table, {
      row_getIsEditing: {
        fn: (row) =>
          editingRowOf(row.table as unknown as RowEditingTable)?.rowId ===
          row.id,
      },
    })
  },
}
