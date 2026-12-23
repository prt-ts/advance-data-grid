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
  /** Validation errors of Draft cells, by row id, then column id. */
  errors?: CellValues<string>
  /** Draft cells whose async validation hasn't finished. */
  pending?: CellValues<true>
  /** Draft cells the Data Source failed to save, with its message, by row id, then column id. */
  saveErrors?: CellValues<string>
}

export const emptyEditDraft: EditDraftState = {
  cells: {},
  transactions: [],
  saved: {},
  errors: {},
  pending: {},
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
  /**
   * Saves the Draft: its Edit Transactions go to `onEditTransaction`, its changes to `onSaveDraft`.
   * Invalid and pending cells stay in the Draft; returns them.
   */
  saveDraft: () => CellValidationIssue[]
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

interface DraftTable extends Table_EditDraft {
  options: TableOptions_EditDraft & {
    onEditTransaction?: (transaction: EditTransaction) => void
    dataSource?: DataGridDataSource<unknown>
  }
  atoms: { editDraft?: { get: () => EditDraftState } }
  getColumn: (
    id: string
  ) => { columnDef: { validate?: CellValidator } } | undefined
  getRow: (id: string, searchAll?: boolean) => { original: RowData }
}

const draftOf = (table: DraftTable) =>
  table.atoms.editDraft?.get() ?? emptyEditDraft

// row editing keeps the editing row's changes in the Draft until the row is saved
const inEditingRow = (table: unknown, change: CellChange) =>
  (
    table as { atoms: { editingRow?: { get: () => { rowId: string } | null } } }
  ).atoms.editingRow?.get()?.rowId === change.rowId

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
    saveErrors: withoutErrors(draft.saveErrors, transaction.changes),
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
      const errors = { ...prev.saveErrors }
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
        saveErrors: errors,
        // batch keeps failed changes for the next Save
        transactions: batch
          ? [...retry, ...prev.transactions]
          : prev.transactions,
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

const has = <T>(values: CellValues<T> | undefined, change: CellChange) =>
  values?.[change.rowId]?.[change.columnId] !== undefined

function setValue<T>(
  values: CellValues<T> | undefined,
  { rowId, columnId }: { rowId: string; columnId: string },
  value: T | undefined
): CellValues<T> {
  const row = { ...values?.[rowId] }
  if (value === undefined) delete row[columnId]
  else row[columnId] = value
  const next = { ...values }
  if (Object.keys(row).length) next[rowId] = row
  else delete next[rowId]
  return next
}

/** Splits Edit Transactions by cell, keeping their order; empty ones are dropped. */
function splitTransactions(
  transactions: EditTransaction[],
  keep: (change: CellChange) => boolean
) {
  const kept: EditTransaction[] = []
  const rest: EditTransaction[] = []
  for (const transaction of transactions) {
    const inKept = transaction.changes.filter(keep)
    const inRest = transaction.changes.filter((change) => !keep(change))
    if (inKept.length) kept.push({ ...transaction, changes: inKept })
    if (inRest.length) rest.push({ ...transaction, changes: inRest })
  }
  return [kept, rest] as const
}

/** Keeps only the Draft's cells (and their validation state) that `keep` accepts. */
function filterDraft(
  draft: EditDraftState,
  keep: (change: CellChange) => boolean
): EditDraftState {
  let { cells, errors, pending } = draft
  for (const change of flatten(cells)) {
    if (keep(change)) continue
    cells = setValue(cells, change, undefined)
    errors = setValue(errors, change, undefined)
    pending = setValue(pending, change, undefined)
  }
  return {
    ...draft,
    cells,
    errors,
    pending,
    transactions: splitTransactions(draft.transactions, keep)[0],
  }
}

const issuesOf = (draft: EditDraftState): CellValidationIssue[] =>
  flatten(draft.cells).flatMap(({ rowId, columnId }) => {
    const error = draft.errors?.[rowId]?.[columnId]
    if (error !== undefined) return [{ rowId, columnId, error }]
    return draft.pending?.[rowId]?.[columnId] ? [{ rowId, columnId }] : []
  })

const blocks = (draft: EditDraftState) => (change: CellChange) =>
  has(draft.errors, change) || has(draft.pending, change)

const cellKey = ({ rowId, columnId }: CellChange) =>
  JSON.stringify([rowId, columnId])

// one AbortController per cell with a running async check
const checks = new WeakMap<object, Map<string, AbortController>>()

function checksOf(table: object) {
  let map = checks.get(table)
  if (!map) checks.set(table, (map = new Map()))
  return map
}

function abortCheck(table: object, change: CellChange) {
  const map = checksOf(table)
  map.get(cellKey(change))?.abort()
  map.delete(cellKey(change))
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

type Check =
  | { kind: "valid" }
  | { kind: "invalid"; error: string }
  | {
      kind: "pending"
      result: Promise<CellValidationResult>
      signal: AbortSignal
    }

function runValidator(table: DraftTable, change: CellChange): Check {
  abortCheck(table, change)
  const validate = table.getColumn(change.columnId)?.columnDef.validate
  if (!validate) return { kind: "valid" }
  const controller = new AbortController()
  let result: ReturnType<CellValidator>
  try {
    let row: RowData = {}
    try {
      row = table.getRow(change.rowId, true).original
    } catch {
      // row not in the model (e.g. not loaded yet)
    }
    result = validate(change.newValue as CellData, {
      row,
      rowId: change.rowId,
      columnId: change.columnId,
      signal: controller.signal,
    })
  } catch (error) {
    return { kind: "invalid", error: errorText(error) }
  }
  if (result instanceof Promise) {
    checksOf(table).set(cellKey(change), controller)
    return { kind: "pending", result, signal: controller.signal }
  }
  return result ? { kind: "invalid", error: result } : { kind: "valid" }
}

/** Saves an Edit Transaction right away (immediate Commit Mode). */
function saveNow(table: DraftTable, transaction: EditTransaction) {
  const { changes } = transaction
  if (serverSave(table)) {
    if (!changes.length) return
    // held in the Draft until the Data Source answers
    table.setEditDraft((prev) => addToDraft(prev, transaction, false))
    saveToDataSource(table, [transaction])
    return
  }
  if (table.options.editOwnership === "uncontrolled") {
    table.setEditDraft((prev) => ({
      ...prev,
      saved: addToSaved(prev.saved, changes),
    }))
  }
  if (changes.length) {
    table.options.onEditTransaction?.({ ...transaction, changes })
  }
}

interface AccessorDef {
  id?: string
  accessorKey?: unknown
  accessorFn?: (row: never, index: number) => unknown
  columns?: AccessorDef[]
}

type Accessor = (row: unknown, index: number) => unknown

function findAccessor(
  columns: readonly AccessorDef[],
  columnId: string
): Accessor | undefined {
  for (const def of columns) {
    const key =
      def.accessorKey === undefined ? undefined : String(def.accessorKey)
    if ((def.id ?? key?.replaceAll(".", "_")) === columnId) {
      if (def.accessorFn) return def.accessorFn as Accessor
      if (key) {
        return (row: unknown) =>
          key
            .split(".")
            .reduce<unknown>(
              (value, part) => (value as Record<string, unknown>)?.[part],
              row
            )
      }
    }
    const found = def.columns && findAccessor(def.columns, columnId)
    if (found) return found
  }
  return undefined
}

/** Keeps the saved edits of cells whose value the host's new `data` left unchanged. */
export function rebaseSavedEdits<TData extends RowData>(
  saved: EditDraftState["saved"],
  previous: ReadonlyArray<TData>,
  next: ReadonlyArray<TData>,
  columns: readonly unknown[],
  getRowId: (row: TData, index: number) => string = (_, index) => String(index)
): EditDraftState["saved"] {
  const indexed = (rows: ReadonlyArray<TData>) =>
    new Map(rows.map((row, index) => [getRowId(row, index), { row, index }]))
  const before = indexed(previous)
  const after = indexed(next)
  const result: EditDraftState["saved"] = {}
  let changed = false
  for (const [rowId, values] of Object.entries(saved)) {
    const kept: Record<string, unknown> = {}
    for (const [columnId, value] of Object.entries(values)) {
      const read =
        findAccessor(columns as AccessorDef[], columnId) ??
        ((row: unknown) => (row as Record<string, unknown>)[columnId])
      const old = before.get(rowId)
      const now = after.get(rowId)
      if (
        old &&
        now &&
        sameValue(read(old.row, old.index), read(now.row, now.index))
      ) {
        kept[columnId] = value
      } else changed = true
    }
    if (Object.keys(kept).length) result[rowId] = kept
  }
  return changed ? result : saved
}

const draftValues = Symbol("draftValues")

/** Writes the saved values and the Draft over `data`; any accessor reads them through `row.getValue`. */
export function applyEditDraftToRows<TData extends RowData>(
  rows: ReadonlyArray<TData>,
  draft: EditDraftState,
  getRowId: (row: TData, index: number) => string = (_, index) => String(index)
): ReadonlyArray<TData> {
  const { cells, saved } = draft
  if (!Object.keys(cells).length && !Object.keys(saved).length) return rows
  return rows.map((row, index) => {
    const id = getRowId(row, index)
    const values: Record<string, unknown> = { ...saved[id] }
    for (const change of Object.values(cells[id] ?? {})) {
      values[change.columnId] = change.newValue
    }
    if (!Object.keys(values).length) return row
    const next = { ...(row as Record<string, unknown>) }
    // plain `accessorKey` columns also see the value on `row.original`
    for (const [columnId, value] of Object.entries(values)) {
      if (Object.hasOwn(next, columnId)) next[columnId] = value
    }
    Object.defineProperty(next, draftValues, { value: values })
    return next as TData
  })
}

export const editDraftFeature: TableFeature = {
  initRowInstanceData: (row) => {
    const values = (row.original as { [draftValues]?: object } | undefined)?.[
      draftValues
    ]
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
          const blocked = blocks(draft)
          const issues = issuesOf(draft)
          const changes = flatten(draft.cells).filter((c) => !blocked(c))
          const [, saved] = splitTransactions(draft.transactions, blocked)
          if (!saved.length) return issues
          if (serverSave(table)) {
            table.setEditDraft((prev) => ({
              ...prev,
              transactions: splitTransactions(
                prev.transactions,
                blocks(prev)
              )[0],
            }))
            saveToDataSource(table, saved)
            return issues
          }
          table.setEditDraft((prev) => ({
            ...filterDraft(prev, blocks(prev)),
            saved: uncontrolled()
              ? addToSaved(
                  prev.saved,
                  flatten(prev.cells).filter((c) => !blocks(prev)(c))
                )
              : prev.saved,
          }))
          save(saved)
          if (changes.length) table.options.onSaveDraft?.(changes)
          return issues
        },
      },
      table_discardDraft: {
        fn: () => {
          checksOf(table).forEach((controller) => controller.abort())
          checks.delete(table)
          table.setEditDraft((prev) => ({
            ...prev,
            cells: {},
            transactions: [],
            errors: {},
            pending: {},
            saveErrors: {},
          }))
        },
      },
      table_getValidationIssues: { fn: () => issuesOf(draftOf(table)) },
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
      cell_getValidationError: {
        fn: (cell) =>
          draftOf(cell.table as unknown as DraftTable).errors?.[cell.row.id]?.[
            cell.column.id
          ],
      },
      cell_getSaveError: {
        fn: (cell) =>
          draftOf(cell.table as unknown as DraftTable).saveErrors?.[
            cell.row.id
          ]?.[cell.column.id],
      },
      cell_getIsValidating: {
        fn: (cell) =>
          !!draftOf(cell.table as unknown as DraftTable).pending?.[
            cell.row.id
          ]?.[cell.column.id],
      },
    })
  },
}

/** Validates an Edit Transaction, then routes it by Commit Mode and ownership; `applyEditTransaction` calls it. */
export function commitEditTransaction(
  anyTable: unknown,
  transaction: EditTransaction
) {
  const table = anyTable as DraftTable
  const batch = table.options.commitMode === "batch"
  const draft = draftOf(table)
  const results = transaction.changes.map((change) => {
    const savedValue = draft.cells[change.rowId]?.[change.columnId]?.oldValue
    // a cell edited back to its saved value leaves the Draft unchecked
    if (has(draft.cells, change) && sameValue(savedValue, change.newValue)) {
      abortCheck(table, change)
      return { change, check: { kind: "valid" } as Check }
    }
    return { change, check: runValidator(table, change) }
  })
  const stays = (change: CellChange) =>
    batch ||
    inEditingRow(table, change) ||
    results.some((r) => r.change === change && r.check.kind !== "valid")
  const [toDraft, toSave] = splitTransactions([transaction], stays)

  // valid edits of cells already in the Draft (immediate) save against the saved value
  const leaving = toSave[0]?.changes.filter((c) => has(draft.cells, c)) ?? []
  const saveNowTransaction = toSave[0] && {
    ...toSave[0],
    changes: toSave[0].changes
      .map((change) =>
        has(draft.cells, change)
          ? {
              ...change,
              oldValue: draft.cells[change.rowId]?.[change.columnId]?.oldValue,
            }
          : change
      )
      .filter(
        (change) =>
          !has(draft.cells, change) ||
          !sameValue(change.oldValue, change.newValue)
      ),
  }
  const touchesDraft =
    !!toDraft[0] ||
    leaving.length > 0 ||
    results.some(
      ({ change }) => has(draft.errors, change) || has(draft.pending, change)
    )

  if (touchesDraft)
    table.setEditDraft((prev) => {
      let next = toDraft[0] ? addToDraft(prev, toDraft[0]) : prev
      if (leaving.length) {
        const gone = new Set(leaving.map(cellKey))
        next = filterDraft(next, (change) => !gone.has(cellKey(change)))
      }
      let { errors, pending } = next
      for (const { change, check } of results) {
        errors = setValue(
          errors,
          change,
          check.kind === "invalid" ? check.error : undefined
        )
        pending = setValue(
          pending,
          change,
          check.kind === "pending" ? (true as const) : undefined
        )
      }
      // cells that left the Draft keep no validation state
      return filterDraft({ ...next, errors, pending }, (change) =>
        has(next.cells, change)
      )
    })
  if (saveNowTransaction) saveNow(table, saveNowTransaction)

  for (const { change, check } of results) {
    if (check.kind !== "pending") continue
    const finish = (result: CellValidationResult) => {
      if (check.signal.aborted) return
      checksOf(table).delete(cellKey(change))
      const error = result || undefined
      const current = draftOf(table)
      const entry = current.cells[change.rowId]?.[change.columnId]
      if (!error && !batch && entry && !inEditingRow(table, change)) {
        table.setEditDraft((prev) =>
          filterDraft(prev, (c) => cellKey(c) !== cellKey(change))
        )
        saveNow(table, { ...transaction, changes: [entry] })
        return
      }
      table.setEditDraft((prev) => ({
        ...prev,
        pending: setValue(prev.pending, change, undefined),
        errors: setValue(prev.errors, change, error),
      }))
    }
    check.result.then(finish, (error: unknown) => finish(errorText(error)))
  }
}

/** The editing row's part of the Draft when its row edit started. */
export interface RowDraftSnapshot {
  cells: Record<string, CellChange>
  errors: Record<string, string>
  transactionCount: number
}

export function snapshotRowDraft(
  anyTable: unknown,
  rowId: string
): RowDraftSnapshot {
  const draft = draftOf(anyTable as DraftTable)
  return {
    cells: draft.cells[rowId] ?? {},
    errors: draft.errors?.[rowId] ?? {},
    transactionCount: draft.transactions.length,
  }
}

function withRow<T>(
  values: CellValues<T> | undefined,
  rowId: string,
  row: Record<string, T> | undefined
): CellValues<T> {
  const next = { ...values }
  if (row && Object.keys(row).length) next[rowId] = row
  else delete next[rowId]
  return next
}

/**
 * Ends a row edit in the Draft. Saving sends the row's changes as one Edit Transaction (batch: one Draft transaction);
 * cancelling puts the row's Draft back as it was.
 */
export function endRowDraft(
  anyTable: unknown,
  rowId: string,
  start: RowDraftSnapshot,
  save: boolean
) {
  const table = anyTable as DraftTable
  const draft = draftOf(table)
  const inRow = (change: CellChange) => change.rowId === rowId
  for (const change of Object.values(draft.cells[rowId] ?? {})) {
    abortCheck(table, change)
  }
  const [, laterOther] = splitTransactions(
    draft.transactions.slice(start.transactionCount),
    inRow
  )
  const earlier = draft.transactions.slice(0, start.transactionCount)
  if (!save) {
    table.setEditDraft((prev) => ({
      ...prev,
      cells: withRow(prev.cells, rowId, start.cells),
      errors: withRow(prev.errors, rowId, start.errors),
      pending: withRow(prev.pending, rowId, undefined),
      transactions: [...earlier, ...laterOther],
    }))
    return
  }
  const now = draft.cells[rowId] ?? {}
  if (table.options.commitMode === "batch") {
    const columnIds = new Set([
      ...Object.keys(start.cells),
      ...Object.keys(now),
    ])
    const changes = [...columnIds].flatMap((columnId) => {
      const before = start.cells[columnId]
      const after = now[columnId]
      const saved = (after ?? before)!.oldValue
      const oldValue = before ? before.newValue : saved
      const newValue = after ? after.newValue : saved
      return sameValue(oldValue, newValue)
        ? []
        : [{ rowId, columnId, oldValue, newValue }]
    })
    table.setEditDraft((prev) => ({
      ...prev,
      transactions: [
        ...earlier,
        ...laterOther,
        ...(changes.length ? [{ source: "edit" as const, changes }] : []),
      ],
    }))
    return
  }
  table.setEditDraft((prev) => filterDraft(prev, (change) => !inRow(change)))
  const changes = Object.values(now)
  if (changes.length) saveNow(table, { source: "edit", changes })
}
