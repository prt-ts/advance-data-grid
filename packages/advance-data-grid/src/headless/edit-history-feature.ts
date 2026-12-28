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
import {
  canStepHistory,
  emptyEditHistory,
  stepHistory,
} from "@/headless/grid-edits"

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
  /** Whether there is an edit to undo. */
  getCanUndo: () => boolean
  /** Whether there is an edit to redo. */
  getCanRedo: () => boolean
  /** Reverts the last Edit Transaction with a new one of source `undo`; returns it. */
  undo: () => EditTransaction | undefined
  /** Re-applies the last undone Edit Transaction with a new one of source `redo`; returns it. */
  redo: () => EditTransaction | undefined
  /** Forgets every undo and redo step. */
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

interface HistoryTable extends Table_EditHistory {
  options: TableOptions_EditHistory
}

/** What a key press does to an edit history, if anything. */
export function getEditHistoryActionForKey(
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
    editHistory: emptyEditHistory,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onEditHistoryChange: makeStateUpdater("editHistory", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as HistoryTable
    assignTableAPIs("editHistoryFeature", anyTable, {
      table_setEditHistory: {
        fn: (updater: Updater<EditHistoryState>) =>
          table.options.onEditHistoryChange?.(updater),
      },
      table_getCanUndo: { fn: () => canStepHistory(table, "undo") },
      table_getCanRedo: { fn: () => canStepHistory(table, "redo") },
      table_undo: { fn: () => stepHistory(table, "undo") },
      table_redo: { fn: () => stepHistory(table, "redo") },
      table_clearEditHistory: {
        fn: () => table.setEditHistory(emptyEditHistory),
      },
      table_getEditHistoryActionForKey: { fn: getEditHistoryActionForKey },
    })
  },
}
