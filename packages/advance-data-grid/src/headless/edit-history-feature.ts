import {
  assignTableAPIs,
  makeStateUpdater,
  type OnChangeFn,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type { EditTransaction } from "@/headless/cell-editing-feature"

/** Edit Transactions that undo and redo can move, newest last. */
export interface EditHistoryState {
  undo: EditTransaction[]
  redo: EditTransaction[]
}

export type EditHistoryAction = "undo" | "redo"

export interface EditHistoryKeyEvent {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

export interface TableState_EditHistory {
  editHistory: EditHistoryState
}

export interface TableOptions_EditHistory {
  onEditHistoryChange?: OnChangeFn<EditHistoryState>
  /** How many Edit Transactions undo can go back; 0 turns undo and redo off. Default 100. */
  editHistoryDepth?: number
}

export interface Table_EditHistory {
  setEditHistory: (updater: Updater<EditHistoryState>) => void
  getCanUndo: () => boolean
  getCanRedo: () => boolean
  /** Reverts the last Edit Transaction with a new one of source `undo`; returns it. */
  undo: () => EditTransaction | undefined
  /** Re-applies the last undone Edit Transaction with a new one of source `redo`; returns it. */
  redo: () => EditTransaction | undefined
  clearEditHistory: () => void
  /** Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y redo. */
  getEditHistoryActionForKey: (
    event: EditHistoryKeyEvent
  ) => EditHistoryAction | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    editHistoryFeature: TableFeature
  }
  interface TableState_FeatureMap {
    editHistoryFeature: TableState_EditHistory
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    editHistoryFeature: TableOptions_EditHistory
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    editHistoryFeature: Table_EditHistory
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

const emptyHistory: EditHistoryState = { undo: [], redo: [] }

interface HistoryTable extends Table_EditHistory {
  options: TableOptions_EditHistory
  atoms: { editHistory?: { get: () => EditHistoryState } }
  applyEditTransaction: (transaction: EditTransaction) => void
  saveDraft?: () => unknown
  discardDraft?: () => void
  getRow: (
    rowId: string,
    searchAll?: boolean
  ) => {
    getAllCellsByColumnId: () => Record<
      string,
      { getValue: () => unknown } | undefined
    >
  }
  setFocusedCell: (rowId: string, columnId: string) => void
}

const historyOf = (table: HistoryTable) =>
  table.atoms.editHistory?.get() ?? emptyHistory

const depthOf = (table: HistoryTable) =>
  Math.max(0, table.options.editHistoryDepth ?? 100)

function currentCell(table: HistoryTable, rowId: string, columnId: string) {
  try {
    return table.getRow(rowId, true).getAllCellsByColumnId()[columnId]
  } catch {
    return undefined
  }
}

function getActionForKey(
  event: EditHistoryKeyEvent
): EditHistoryAction | undefined {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return undefined
  const key = event.key.toLowerCase()
  if (key === "z") return event.shiftKey ? "redo" : "undo"
  if (key === "y" && !event.shiftKey) return "redo"
  return undefined
}

export const editHistoryFeature: TableFeature = {
  getInitialState: (initialState) => ({
    editHistory: emptyHistory,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onEditHistoryChange: makeStateUpdater("editHistory", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as HistoryTable
    const apply = table.applyEditTransaction

    // Every Edit Transaction passes the editing funnel: record it there.
    table.applyEditTransaction = (transaction) => {
      apply(transaction)
      const depth = depthOf(table)
      if (depth === 0 || transaction.changes.length === 0) return
      table.setEditHistory((history) => ({
        undo: [...history.undo, transaction].slice(-depth),
        redo: [],
      }))
    }

    // saving or discarding the Draft starts a new history
    const { saveDraft, discardDraft } = table
    if (saveDraft) {
      table.saveDraft = () => {
        const result = saveDraft()
        table.setEditHistory(emptyHistory)
        return result
      }
    }
    if (discardDraft) {
      table.discardDraft = () => {
        discardDraft()
        table.setEditHistory(emptyHistory)
      }
    }

    const step = (action: EditHistoryAction) => {
      if (depthOf(table) === 0) return undefined
      const history = historyOf(table)
      const from = action === "undo" ? history.undo : history.redo
      const target = from.at(-1)
      if (!target) return undefined
      const changes = target.changes.map((change) => {
        const value = action === "undo" ? change.oldValue : change.newValue
        const cell = currentCell(table, change.rowId, change.columnId)
        const current = cell
          ? cell.getValue()
          : action === "undo"
            ? change.newValue
            : change.oldValue
        return { ...change, oldValue: current, newValue: value }
      })
      const transaction: EditTransaction = { source: action, changes }
      apply(transaction)
      table.setEditHistory((old) =>
        action === "undo"
          ? { undo: old.undo.slice(0, -1), redo: [...old.redo, target] }
          : { undo: [...old.undo, target], redo: old.redo.slice(0, -1) }
      )
      const first = changes[0]
      if (first && currentCell(table, first.rowId, first.columnId)) {
        table.setFocusedCell(first.rowId, first.columnId)
      }
      return transaction
    }

    assignTableAPIs("editHistoryFeature", anyTable, {
      table_setEditHistory: {
        fn: (updater: Updater<EditHistoryState>) =>
          table.options.onEditHistoryChange?.(updater),
      },
      table_getCanUndo: {
        fn: () => depthOf(table) > 0 && historyOf(table).undo.length > 0,
      },
      table_getCanRedo: {
        fn: () => depthOf(table) > 0 && historyOf(table).redo.length > 0,
      },
      table_undo: { fn: () => step("undo") },
      table_redo: { fn: () => step("redo") },
      table_clearEditHistory: {
        fn: () => table.setEditHistory(emptyHistory),
      },
      table_getEditHistoryActionForKey: { fn: getActionForKey },
    })
  },
}
