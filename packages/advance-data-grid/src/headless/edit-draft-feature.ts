import {
  assignPrototypeAPIs,
  type CellData,
  assignTableAPIs,
  makeStateUpdater,
  type OnChangeFn,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type {
  CellChange,
  EditTransaction,
} from "@/headless/cell-editing-feature"
import { editedValuesOf } from "@/headless/edited-rows"
import {
  discardDraft,
  emptyEditDraft,
  getDraftChanges,
  getValidationIssues,
  saveDraft,
} from "@/headless/grid-edits"

/** Who owns the rows: the host (`controlled`) or the Grid, which keeps a Draft over `data` (`uncontrolled`). */
export type EditOwnership = "controlled" | "uncontrolled"

/** When Edit Transactions are saved: right after each one, or together when the Draft is saved. */
export type CommitMode = "immediate" | "batch"

type CellValues<T> = Record<string, Record<string, T>>

export interface EditDraftState {
  /** The Draft: unsaved changes by row id, then column id. */
  cells: CellValues<CellChange>
  /** Edit Transactions collected since the last save. */
  transactions: EditTransaction[]
  /** Uncontrolled ownership: values the Grid saved over `data`, by row id, then column id. */
  saved: CellValues<unknown>
  /** Validation errors of Draft cells, by row id, then column id. */
  errors?: CellValues<string>
  /** Draft cells whose async validation hasn't finished. */
  pending?: CellValues<true>
  /** Draft cells the Data Source failed to save, with its message, by row id, then column id. */
  saveErrors?: CellValues<string>
}

/** An error message, or nothing when the value is valid. */
export type CellValidationResult = string | null | undefined | void

export interface CellValidationContext<TData extends RowData = RowData> {
  /** The row before this change. */
  row: TData
  rowId: string
  columnId: string
  /** Aborted when a newer edit of the cell replaces this check. */
  signal: AbortSignal
}

/** Checks a cell's new value; return a Promise for an async check. */
export type CellValidator<
  TData extends RowData = RowData,
  TValue extends CellData = CellData,
> = (
  value: TValue,
  context: CellValidationContext<TData>
) => CellValidationResult | Promise<CellValidationResult>

export interface ColumnDef_EditDraft<
  TData extends RowData,
  TValue extends CellData,
> {
  /** Runs on each edit; an invalid or pending value stays in the Draft and isn't saved. */
  validate?: CellValidator<TData, TValue>
}

/** A Draft cell that can't be saved yet. */
export interface CellValidationIssue {
  rowId: string
  columnId: string
  /** Undefined while an async check is pending. */
  error?: string
}

export interface TableState_EditDraft {
  editDraft: EditDraftState
}

export interface TableOptions_EditDraft {
  /** `controlled` (default): the host applies saved Edit Transactions to `data`. `uncontrolled`: the Grid keeps them. */
  editOwnership?: EditOwnership
  /** `immediate` (default) saves each Edit Transaction; `batch` collects them in the Draft until it is saved. */
  commitMode?: CommitMode
  onEditDraftChange?: OnChangeFn<EditDraftState>
  /** Receives the Draft's changes each time it is saved. */
  onSaveDraft?: (changes: CellChange[]) => void
}

export interface Table_EditDraft {
  setEditDraft: (updater: Updater<EditDraftState>) => void
  /** The Draft's changes: each Dirty Cell with its saved and its Draft value. */
  getDraftChanges: () => CellChange[]
  /** Saves the Draft (`onEditTransaction`, `onSaveDraft`); returns the invalid and pending cells, which stay. */
  saveDraft: () => CellValidationIssue[]
  /** Drops every unsaved change. */
  discardDraft: () => void
  /** Draft cells that are invalid or still being checked. */
  getValidationIssues: () => CellValidationIssue[]
}

export interface Cell_EditDraft {
  /** Whether the cell's Draft value differs from its saved value. */
  getIsDirty: () => boolean
  /** The cell's validation error, if its Draft value is invalid. */
  getValidationError: () => string | undefined
  /** Whether an async check of the cell's Draft value is running. */
  getIsValidating: () => boolean
  /** Why the Data Source did not save the cell's Draft value, if it failed. */
  getSaveError: () => string | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    editDraftFeature: TableFeature
  }
  interface TableState_FeatureMap {
    editDraftFeature: TableState_EditDraft
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    editDraftFeature: TableOptions_EditDraft
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    editDraftFeature: Table_EditDraft
  }
  interface Cell_FeatureMap {
    editDraftFeature: Cell_EditDraft
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    editDraftFeature: ColumnDef_EditDraft<TData, TValue>
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface DraftTable {
  options: TableOptions_EditDraft
  atoms: { editDraft?: { get: () => EditDraftState } }
}

const draftOf = (table: unknown) =>
  (table as DraftTable).atoms.editDraft?.get() ?? emptyEditDraft

export const editDraftFeature: TableFeature = {
  initRowInstanceData: (row) => {
    const values = editedValuesOf(row.original)
    if (values) Object.assign(row._valuesCache, values)
  },
  getInitialState: (initialState) => ({
    editDraft: emptyEditDraft,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onEditDraftChange: makeStateUpdater("editDraft", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as DraftTable
    assignTableAPIs("editDraftFeature", anyTable, {
      table_setEditDraft: {
        fn: (updater: Updater<EditDraftState>) =>
          table.options.onEditDraftChange?.(updater),
      },
      table_getDraftChanges: { fn: () => getDraftChanges(table) },
      table_saveDraft: { fn: () => saveDraft(table) },
      table_discardDraft: { fn: () => discardDraft(table) },
      table_getValidationIssues: { fn: () => getValidationIssues(table) },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("editDraftFeature", prototype, table, {
      cell_getIsDirty: {
        fn: (cell) =>
          !!draftOf(cell.table).cells[cell.row.id]?.[cell.column.id],
      },
      cell_getValidationError: {
        fn: (cell) =>
          draftOf(cell.table).errors?.[cell.row.id]?.[cell.column.id],
      },
      cell_getSaveError: {
        fn: (cell) =>
          draftOf(cell.table).saveErrors?.[cell.row.id]?.[cell.column.id],
      },
      cell_getIsValidating: {
        fn: (cell) =>
          !!draftOf(cell.table).pending?.[cell.row.id]?.[cell.column.id],
      },
    })
  },
}
