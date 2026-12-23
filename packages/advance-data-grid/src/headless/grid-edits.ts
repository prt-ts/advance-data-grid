import type { CellData, RowData } from "@tanstack/react-table"

import type {
  CellChange,
  EditTransaction,
} from "@/headless/cell-editing-feature"
import type {
  CellValidationIssue,
  CellValidationResult,
  CellValidator,
  EditDraftState,
  Table_EditDraft,
  TableOptions_EditDraft,
} from "@/headless/edit-draft-feature"
import type {
  EditHistoryAction,
  EditHistoryState,
  Table_EditHistory,
  TableOptions_EditHistory,
} from "@/headless/edit-history-feature"
import type {
  EditingRowState,
  Table_RowEditing,
  TableOptions_RowEditing,
} from "@/headless/row-editing-feature"
import { sameValue } from "@/headless/same-value"
import {
  updateServerRows,
  type DataGridDataSource,
  type DataGridSaveResult,
} from "@/headless/server-row-model-feature"

// The life of an edit: every change is converted, validated, routed by Commit Mode and recorded for undo here.
// The editing, Draft, row editing and history features register these functions on the table.

type CellValues<T> = Record<string, Record<string, T>>

export const emptyEditDraft: EditDraftState = {
  cells: {},
  transactions: [],
  saved: {},
  errors: {},
  pending: {},
}

export const emptyEditHistory: EditHistoryState = { undo: [], redo: [] }

interface EditCell {
  row: { id: string }
  column: { id: string }
  getValue: () => unknown
  toStoredValue?: (value: unknown) => unknown
}

interface EditTable
  extends Table_EditDraft, Table_RowEditing, Partial<Table_EditHistory> {
  options: TableOptions_EditDraft &
    TableOptions_RowEditing &
    TableOptions_EditHistory & {
      formulas?: unknown
      onEditTransaction?: (transaction: EditTransaction) => void
      dataSource?: DataGridDataSource<unknown>
    }
  atoms: {
    editDraft?: { get: () => EditDraftState }
    editingRow?: { get: () => EditingRowState | null }
    editHistory?: { get: () => EditHistoryState }
  }
  getColumn: (
    id: string
  ) => { columnDef: { validate?: CellValidator } } | undefined
  getRow: (
    id: string,
    searchAll?: boolean
  ) => {
    original: RowData
    getAllCellsByColumnId: () => Record<string, EditCell | undefined>
  }
  setEditingCell: (updater: null) => void
  setFocusedCell: (rowId: string, columnId: string) => void
}

const draftOf = (table: EditTable) =>
  table.atoms.editDraft?.get() ?? emptyEditDraft

const editingRowOf = (table: EditTable) => table.atoms.editingRow?.get() ?? null

// row editing keeps the editing row's changes in the Draft until the row is saved
const inEditingRow = (table: EditTable, change: CellChange) =>
  editingRowOf(table)?.rowId === change.rowId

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

const serverSave = (table: EditTable) => table.options.dataSource?.save

// Sends Edit Transactions to the Data Source; saved cells leave the Draft, failed ones stay with their error.
function saveToDataSource(table: EditTable, transactions: EditTransaction[]) {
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
  value: NoInfer<T> | undefined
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

function runValidator(table: EditTable, change: CellChange): Check {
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
function saveNow(table: EditTable, transaction: EditTransaction) {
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

// Validates an Edit Transaction, then routes it by Commit Mode and ownership.
function commit(table: EditTable, transaction: EditTransaction) {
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

const historyDepth = (table: EditTable) =>
  Math.max(0, table.options.editHistoryDepth ?? 100)

function record(table: EditTable, transaction: EditTransaction | undefined) {
  const depth = historyDepth(table)
  if (depth === 0 || !transaction?.changes.length) return
  table.setEditHistory?.((history) => ({
    undo: [...history.undo, transaction].slice(-depth),
    redo: [],
  }))
}

function findCell(table: EditTable, rowId: string, columnId: string) {
  try {
    return table.getRow(rowId, true).getAllCellsByColumnId()[columnId]
  } catch {
    return undefined
  }
}

// typed and pasted formulas are stored with references by id
function toStored(
  table: EditTable,
  transaction: EditTransaction
): EditTransaction {
  if (!table.options.formulas) return transaction
  const changes = transaction.changes.map((change) => {
    const cell = findCell(table, change.rowId, change.columnId)
    const newValue = cell?.toStoredValue?.(change.newValue) ?? change.newValue
    return newValue === change.newValue ? change : { ...change, newValue }
  })
  return { ...transaction, changes }
}

/** Applies one user action's changes as one undo step; returns the Edit Transaction as stored. */
export function applyEdits(
  anyTable: unknown,
  transaction: EditTransaction
): EditTransaction {
  const table = anyTable as EditTable
  const stored = toStored(table, transaction)
  // the editing row's changes are recorded when the row is saved
  const [, outsideRow] = splitTransactions([stored], (change) =>
    inEditingRow(table, change)
  )
  commit(table, stored)
  record(table, outsideRow[0])
  return stored
}

/** Changes one cell; nothing happens when the value is unchanged. */
export function editCell(anyTable: unknown, cell: EditCell, value: unknown) {
  const oldValue = cell.getValue()
  const newValue = cell.toStoredValue?.(value) ?? value
  if (sameValue(oldValue, newValue)) return
  applyEdits(anyTable, {
    source: "edit",
    changes: [
      { rowId: cell.row.id, columnId: cell.column.id, oldValue, newValue },
    ],
  })
}

export const getDraftChanges = (anyTable: unknown) =>
  flatten(draftOf(anyTable as EditTable).cells)

export const getValidationIssues = (anyTable: unknown) =>
  issuesOf(draftOf(anyTable as EditTable))

function saveValidCells(table: EditTable): CellValidationIssue[] {
  const draft = draftOf(table)
  const blocked = blocks(draft)
  const issues = issuesOf(draft)
  const changes = flatten(draft.cells).filter((c) => !blocked(c))
  const [, saved] = splitTransactions(draft.transactions, blocked)
  if (!saved.length) return issues
  if (serverSave(table)) {
    table.setEditDraft((prev) => ({
      ...prev,
      transactions: splitTransactions(prev.transactions, blocks(prev))[0],
    }))
    saveToDataSource(table, saved)
    return issues
  }
  table.setEditDraft((prev) => ({
    ...filterDraft(prev, blocks(prev)),
    saved:
      table.options.editOwnership === "uncontrolled"
        ? addToSaved(
            prev.saved,
            flatten(prev.cells).filter((c) => !blocks(prev)(c))
          )
        : prev.saved,
  }))
  for (const transaction of saved) {
    table.options.onEditTransaction?.(transaction)
  }
  if (changes.length) table.options.onSaveDraft?.(changes)
  return issues
}

/** Saves the Draft's valid cells and starts a new undo history; returns the cells that stay. */
export function saveDraft(anyTable: unknown) {
  const table = anyTable as EditTable
  const issues = saveValidCells(table)
  table.setEditHistory?.(emptyEditHistory)
  return issues
}

/** Drops the Draft and starts a new undo history. */
export function discardDraft(anyTable: unknown) {
  const table = anyTable as EditTable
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
  table.setEditHistory?.(emptyEditHistory)
}

/** The editing row's part of the Draft when its row edit started. */
export interface RowDraftSnapshot {
  cells: Record<string, CellChange>
  errors: Record<string, string>
  transactionCount: number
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

// the row's changes since its edit started
function rowChanges(
  rowId: string,
  start: RowDraftSnapshot,
  now: Record<string, CellChange>
): CellChange[] {
  const columnIds = new Set([...Object.keys(start.cells), ...Object.keys(now)])
  return [...columnIds].flatMap((columnId) => {
    const before = start.cells[columnId]
    const after = now[columnId]
    const saved = (after ?? before)!.oldValue
    const oldValue = before ? before.newValue : saved
    const newValue = after ? after.newValue : saved
    return sameValue(oldValue, newValue)
      ? []
      : [{ rowId, columnId, oldValue, newValue }]
  })
}

function closeRow(table: EditTable) {
  table.setEditingRow(null)
  table.setEditingCell(null)
}

function rowError(table: EditTable, rowId: string): CellValidationResult {
  const { validateRow } = table.options
  if (!validateRow) return undefined
  let row: RowData = {}
  try {
    row = table.getRow(rowId, true).original
  } catch {
    // row left the model
  }
  const changes = getDraftChanges(table).filter((c) => c.rowId === rowId)
  try {
    return validateRow(row, { rowId, changes })
  } catch (thrown) {
    return errorText(thrown)
  }
}

/** Starts editing a whole row, saving the row being edited first; false when that is blocked. */
export function startRowEdit(anyTable: unknown, rowId: string) {
  const table = anyTable as EditTable
  const current = editingRowOf(table)
  if (current?.rowId === rowId) return true
  if (current && !saveRowEdit(table)) return false
  const draft = draftOf(table)
  table.setEditingRow({
    rowId,
    start: {
      cells: draft.cells[rowId] ?? {},
      errors: draft.errors?.[rowId] ?? {},
      transactionCount: draft.transactions.length,
    },
  })
  return true
}

/** Saves the editing row as one Edit Transaction; false while a cell or the row rule blocks it. */
export function saveRowEdit(anyTable: unknown) {
  const table = anyTable as EditTable
  const state = editingRowOf(table)
  if (!state) return true
  const { rowId, start } = state
  if (getValidationIssues(table).some((issue) => issue.rowId === rowId)) {
    if (state.error) table.setEditingRow({ ...state, error: undefined })
    return false
  }
  const error = rowError(table, rowId)
  if (error) {
    table.setEditingRow({ ...state, error })
    return false
  }
  const now = draftOf(table).cells[rowId] ?? {}
  const edit: EditTransaction = {
    source: "edit",
    changes: rowChanges(rowId, start, now),
  }
  if (table.options.commitMode === "batch") {
    const collected = withoutRowEdits(table, rowId, start)
    table.setEditDraft((prev) => ({
      ...prev,
      transactions: edit.changes.length ? [...collected, edit] : collected,
    }))
  } else {
    table.setEditDraft((prev) => filterDraft(prev, (c) => c.rowId !== rowId))
    const changes = Object.values(now)
    if (changes.length) saveNow(table, { source: "edit", changes })
  }
  record(table, edit)
  closeRow(table)
  return true
}

/** Closes the row's editors and restores the row's part of the Draft. */
export function cancelRowEdit(anyTable: unknown) {
  const table = anyTable as EditTable
  const state = editingRowOf(table)
  if (!state) return
  const { rowId, start } = state
  for (const change of Object.values(draftOf(table).cells[rowId] ?? {})) {
    abortCheck(table, change)
  }
  const transactions = withoutRowEdits(table, rowId, start)
  table.setEditDraft((prev) => ({
    ...prev,
    cells: withRow(prev.cells, rowId, start.cells),
    errors: withRow(prev.errors, rowId, start.errors),
    pending: withRow(prev.pending, rowId, undefined),
    transactions,
  }))
  closeRow(table)
}

// the Draft's Edit Transactions without those made in the row since its edit started
function withoutRowEdits(
  table: EditTable,
  rowId: string,
  start: RowDraftSnapshot
) {
  const { transactions } = draftOf(table)
  const [others] = splitTransactions(
    transactions.slice(start.transactionCount),
    (change) => change.rowId !== rowId
  )
  return [...transactions.slice(0, start.transactionCount), ...others]
}

// an open row edit is undone by cancelling it, so steps that touch its row wait
function nextStep(table: EditTable, action: EditHistoryAction) {
  if (historyDepth(table) === 0) return undefined
  const target = table.atoms.editHistory?.get()[action].at(-1)
  return target?.changes.some((change) => inEditingRow(table, change))
    ? undefined
    : target
}

export const canStepHistory = (anyTable: unknown, action: EditHistoryAction) =>
  !!nextStep(anyTable as EditTable, action)

/** Reverts or re-applies the last Edit Transaction and focuses its first cell; returns the new one. */
export function stepHistory(anyTable: unknown, action: EditHistoryAction) {
  const table = anyTable as EditTable
  const target = nextStep(table, action)
  if (!target) return undefined
  const undoing = action === "undo"
  const changes = target.changes.map((change) => {
    const cell = findCell(table, change.rowId, change.columnId)
    const from = undoing ? change.newValue : change.oldValue
    return {
      ...change,
      oldValue: cell ? cell.getValue() : from,
      newValue: undoing ? change.oldValue : change.newValue,
    }
  })
  const transaction: EditTransaction = { source: action, changes }
  commit(table, transaction)
  table.setEditHistory?.((old) =>
    undoing
      ? { undo: old.undo.slice(0, -1), redo: [...old.redo, target] }
      : { undo: [...old.undo, target], redo: old.redo.slice(0, -1) }
  )
  const first = changes[0]
  if (first && findCell(table, first.rowId, first.columnId)) {
    table.setFocusedCell(first.rowId, first.columnId)
  }
  return transaction
}
