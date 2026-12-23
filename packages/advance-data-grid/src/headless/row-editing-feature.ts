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
import {
  endRowDraft,
  snapshotRowDraft,
  type CellValidationResult,
  type RowDraftSnapshot,
} from "@/headless/edit-draft-feature"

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
  /**
   * Saves the editing row as one Edit Transaction. Blocked (returns false) while a cell of the row is invalid or
   * being checked, or the row validator returns an error. Reads the Draft, so write the cell values first.
   */
  saveRowEdit: () => boolean
  /** Closes the row's editors and restores the row. */
  cancelRowEdit: () => void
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

interface RowEditingTable extends Table_RowEditing {
  options: TableOptions_RowEditing & {
    onEditingCellChange?: OnChangeFn<null>
  }
  atoms: { editingRow?: { get: () => EditingRowState | null } }
  getRow: (rowId: string, searchAll?: boolean) => { original: RowData }
  getValidationIssues: () => { rowId: string }[]
  getDraftChanges: () => CellChange[]
  setEditingCell: (updater: null) => void
}

const editingRowOf = (table: RowEditingTable) =>
  table.atoms.editingRow?.get() ?? null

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
    const close = () => {
      table.setEditingRow(null)
      table.setEditingCell(null)
    }
    assignTableAPIs("rowEditingFeature", anyTable, {
      table_setEditingRow: {
        fn: (updater: Updater<EditingRowState | null>) =>
          table.options.onEditingRowChange?.(updater),
      },
      table_startRowEditing: {
        fn: (rowId: string) => {
          const current = editingRowOf(table)
          if (current?.rowId === rowId) return true
          if (current && !table.saveRowEdit()) return false
          table.setEditingRow({
            rowId,
            start: snapshotRowDraft(table, rowId),
          })
          return true
        },
      },
      table_saveRowEdit: {
        fn: () => {
          const state = editingRowOf(table)
          if (!state) return true
          const { rowId } = state
          if (table.getValidationIssues().some((i) => i.rowId === rowId)) {
            if (state.error) table.setEditingRow({ ...state, error: undefined })
            return false
          }
          const { validateRow } = table.options
          if (validateRow) {
            let row: RowData = {}
            try {
              row = table.getRow(rowId, true).original
            } catch {
              // row left the model
            }
            const changes = table
              .getDraftChanges()
              .filter((change) => change.rowId === rowId)
            let error: CellValidationResult
            try {
              error = validateRow(row, { rowId, changes })
            } catch (thrown) {
              error = thrown instanceof Error ? thrown.message : String(thrown)
            }
            if (error) {
              table.setEditingRow({ ...state, error })
              return false
            }
          }
          endRowDraft(table, rowId, state.start, true)
          close()
          return true
        },
      },
      table_cancelRowEdit: {
        fn: () => {
          const state = editingRowOf(table)
          if (!state) return
          endRowDraft(table, state.rowId, state.start, false)
          close()
        },
      },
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
