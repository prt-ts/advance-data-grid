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
import {
  updateServerRows,
  type DataGridDataSource,
  type DataGridSaveResult,
} from "@/headless/server-row-model-feature"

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
  /** Draft cells the Data Source failed to save, with its message, by row id, then column id. */
  errors?: CellValues<string>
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
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface DraftTable extends Table_EditDraft {
  options: TableOptions_EditDraft & {
    onEditTransaction?: (transaction: EditTransaction) => void
    dataSource?: DataGridDataSource<unknown>
  }
  atoms: { editDraft?: { get: () => EditDraftState } }
}

const draftOf = (table: DraftTable) =>
  table.atoms.editDraft?.get() ?? emptyEditDraft

const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

function withoutErrors(
  errors: CellValues<string> | undefined,
  changes: CellChange[]
) {
  if (!errors) return errors
  const next = { ...errors }
  for (const { rowId, columnId } of changes) {
    if (!next[rowId]?.[columnId]) continue
    const { [columnId]: _removed, ...rest } = next[rowId]
    if (Object.keys(rest).length) next[rowId] = rest
    else delete next[rowId]
  }
  return next
}

function addToDraft(
  draft: EditDraftState,
  transaction: EditTransaction,
  collect = true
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
    errors: withoutErrors(draft.errors, transaction.changes),
    transactions: collect
      ? [...draft.transactions, transaction]
      : draft.transactions,
  }
}

const serverSave = (table: DraftTable) => table.options.dataSource?.save

// Sends Edit Transactions to the Data Source; saved cells leave the Draft, failed ones stay with their error.
function saveToDataSource(table: DraftTable, transactions: EditTransaction[]) {
  const save = serverSave(table)!
  const settle = (result: DataGridSaveResult, rejected?: string) => {
    const failures = new Map<string, string>()
    for (const failure of result.failures ?? []) {
      failures.set(`${failure.rowId}\u0000${failure.columnId}`, failure.error)
    }
    const errorOf = (change: CellChange) =>
      rejected ?? failures.get(`${change.rowId}\u0000${change.columnId}`)
    const saved = transactions
      .map((t) => ({ ...t, changes: t.changes.filter((c) => !errorOf(c)) }))
      .filter((t) => t.changes.length)
    const savedChanges = saved.flatMap((t) => t.changes)
    updateServerRows(table, savedChanges)
    const batch = table.options.commitMode === "batch"
    table.setEditDraft((prev) => {
      const cells = { ...prev.cells }
      const errors = { ...prev.errors }
      const retry: EditTransaction[] = []
      for (const transaction of transactions) {
        const failed: CellChange[] = []
        for (const change of transaction.changes) {
          const { rowId, columnId } = change
          const current = cells[rowId]?.[columnId]
          const error = errorOf(change)
          if (error) {
            if (!current || !sameValue(current.newValue, change.newValue)) {
              continue
            }
            errors[rowId] = { ...errors[rowId], [columnId]: error }
            failed.push(change)
            continue
          }
          if (errors[rowId]?.[columnId]) {
            const { [columnId]: _saved, ...rest } = errors[rowId]
            if (Object.keys(rest).length) errors[rowId] = rest
            else delete errors[rowId]
          }
          if (!current) continue
          const row = { ...cells[rowId] }
          if (sameValue(current.newValue, change.newValue)) {
            delete row[columnId]
          } else row[columnId] = { ...current, oldValue: change.newValue }
          if (Object.keys(row).length) cells[rowId] = row
          else delete cells[rowId]
        }
        if (failed.length) retry.push({ ...transaction, changes: failed })
      }
      return {
        ...prev,
        cells,
        errors,
        // batch keeps failed changes for the next Save
        transactions: batch ? [...retry, ...prev.transactions] : prev.transactions,
      }
    })
    for (const transaction of saved) {
      table.options.onEditTransaction?.(transaction)
    }
    if (batch && savedChanges.length) table.options.onSaveDraft?.(savedChanges)
  }
  const fail = (error: unknown) =>
    settle({}, error instanceof Error ? error.message : String(error))
  try {
    save({ transactions }).then((result) => settle(result ?? {}), fail)
  } catch (error) {
    fail(error)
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
          if (serverSave(table)) {
            table.setEditDraft((prev) => ({ ...prev, transactions: [] }))
            saveToDataSource(table, draft.transactions)
            return
          }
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
            errors: {},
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
      cell_getSaveError: {
        fn: (cell) =>
          draftOf(cell.table as unknown as DraftTable).errors?.[cell.row.id]?.[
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
  if (serverSave(table)) {
    // held in the Draft until the Data Source answers
    table.setEditDraft((prev) => addToDraft(prev, transaction, false))
    saveToDataSource(table, [transaction])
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
