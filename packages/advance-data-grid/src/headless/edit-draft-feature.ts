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

import type {
  CellChange,
  EditTransaction,
} from "@/headless/cell-editing-feature"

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
}

export const emptyEditDraft: EditDraftState = {
  cells: {},
  transactions: [],
  saved: {},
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
  /** Saves the Draft: its Edit Transactions go to `onEditTransaction`, its changes to `onSaveDraft`. */
  saveDraft: () => void
  discardDraft: () => void
}

export interface Cell_EditDraft {
  /** Whether the cell's Draft value differs from its saved value. */
  getIsDirty: () => boolean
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
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface DraftTable extends Table_EditDraft {
  options: TableOptions_EditDraft & {
    onEditTransaction?: (transaction: EditTransaction) => void
  }
  atoms: { editDraft?: { get: () => EditDraftState } }
}

const draftOf = (table: DraftTable) =>
  table.atoms.editDraft?.get() ?? emptyEditDraft

const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

function addToDraft(
  draft: EditDraftState,
  transaction: EditTransaction
): EditDraftState {
  const cells = { ...draft.cells }
  for (const change of transaction.changes) {
    const row = { ...cells[change.rowId] }
    const oldValue = row[change.columnId]?.oldValue ?? change.oldValue
    if (sameValue(oldValue, change.newValue)) delete row[change.columnId]
    else row[change.columnId] = { ...change, oldValue }
    if (Object.keys(row).length) cells[change.rowId] = row
    else delete cells[change.rowId]
  }
  return {
    ...draft,
    cells,
    transactions: [...draft.transactions, transaction],
  }
}

function addToSaved(
  saved: CellValues<unknown>,
  changes: CellChange[]
): CellValues<unknown> {
  const next = { ...saved }
  for (const change of changes) {
    next[change.rowId] = {
      ...next[change.rowId],
      [change.columnId]: change.newValue,
    }
  }
  return next
}

const flatten = (cells: CellValues<CellChange>) =>
  Object.values(cells).flatMap((row) => Object.values(row))

/** Writes the saved values and the Draft over `data`, by column id (fits `accessorKey` columns). */
export function applyEditDraftToRows<TData extends RowData>(
  rows: ReadonlyArray<TData>,
  draft: EditDraftState,
  getRowId: (row: TData, index: number) => string = (_, index) => String(index)
): ReadonlyArray<TData> {
  const { cells, saved } = draft
  if (!Object.keys(cells).length && !Object.keys(saved).length) return rows
  return rows.map((row, index) => {
    const id = getRowId(row, index)
    const savedValues = saved[id]
    const draftValues = cells[id]
    if (!savedValues && !draftValues) return row
    const next = { ...(row as Record<string, unknown>), ...savedValues }
    for (const change of Object.values(draftValues ?? {})) {
      next[change.columnId] = change.newValue
    }
    return next as TData
  })
}

export const editDraftFeature: TableFeature = {
  getInitialState: (initialState) => ({
    editDraft: emptyEditDraft,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onEditDraftChange: makeStateUpdater("editDraft", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as DraftTable
    const uncontrolled = () => table.options.editOwnership === "uncontrolled"
    const save = (transactions: EditTransaction[]) => {
      for (const transaction of transactions) {
        table.options.onEditTransaction?.(transaction)
      }
    }
    assignTableAPIs("editDraftFeature", anyTable, {
      table_setEditDraft: {
        fn: (updater: Updater<EditDraftState>) =>
          table.options.onEditDraftChange?.(updater),
      },
      table_getDraftChanges: { fn: () => flatten(draftOf(table).cells) },
      table_saveDraft: {
        fn: () => {
          const draft = draftOf(table)
          const changes = flatten(draft.cells)
          if (!draft.transactions.length) return
          table.setEditDraft((prev) => ({
            cells: {},
            transactions: [],
            saved: uncontrolled()
              ? addToSaved(prev.saved, flatten(prev.cells))
              : prev.saved,
          }))
          save(draft.transactions)
          if (changes.length) table.options.onSaveDraft?.(changes)
        },
      },
      table_discardDraft: {
        fn: () =>
          table.setEditDraft((prev) => ({
            ...prev,
            cells: {},
            transactions: [],
          })),
      },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("editDraftFeature", prototype, table, {
      cell_getIsDirty: {
        fn: (cell) =>
          !!draftOf(cell.table as unknown as DraftTable).cells[cell.row.id]?.[
            cell.column.id
          ],
      },
    })
  },
}

/** Routes an Edit Transaction by Commit Mode and ownership; `applyEditTransaction` calls it. */
export function commitEditTransaction(
  anyTable: unknown,
  transaction: EditTransaction
) {
  const table = anyTable as DraftTable
  if (table.options.commitMode === "batch") {
    table.setEditDraft((prev) => addToDraft(prev, transaction))
    return
  }
  if (table.options.editOwnership === "uncontrolled") {
    table.setEditDraft((prev) => ({
      ...prev,
      saved: addToSaved(prev.saved, transaction.changes),
    }))
  }
  table.options.onEditTransaction?.(transaction)
}
