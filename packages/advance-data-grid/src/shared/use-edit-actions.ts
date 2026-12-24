"use client"

import type { RowData } from "@tanstack/react-table"
import { useContext, useState, useSyncExternalStore } from "react"

import type { EditHistoryAction } from "@/headless/edit-history-feature"
import type { DataGridInstance } from "@/headless/features"
import type { DataGridText } from "@/headless/grid-text"
import { GridContext, type AnyDataGrid } from "@/shared/data-grid-context"
import { FocusContext } from "@/shared/data-grid-focus"
import { sharedSubscribe } from "@/lib/shared-subscribe"

function useGridOrContext<TData extends RowData>(
  part: string,
  gridProp: DataGridInstance<TData, unknown> | undefined
) {
  const contextGrid = useContext(GridContext)
  const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
  if (!grid) {
    throw new Error(`${part} needs a grid prop outside <DataGridRoot>.`)
  }
  return grid
}

/** The Undo and Redo buttons. */
export function useHistoryActions<TData extends RowData>(
  gridProp: DataGridInstance<TData, unknown> | undefined
) {
  const grid = useGridOrContext("DataGridHistoryActions", gridProp)
  const focus = useContext(FocusContext)
  // a step that touches the row being edited waits for it
  const getAvailable = () => `${+grid.getCanUndo()}${+grid.getCanRedo()}`
  const available = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "editHistory", "editingRow"),
    getAvailable,
    getAvailable
  )
  const step = (action: EditHistoryAction) => {
    if (grid[action]()) focus?.reveal()
  }
  const text: DataGridText = grid.getText()
  return {
    text,
    rtl: grid.getDirection() === "rtl",
    canUndo: available[0] === "1",
    canRedo: available[1] === "1",
    undo: () => step("undo"),
    redo: () => step("redo"),
  }
}

/** The Draft's change count, and saving or discarding it. */
export function useDraftActions<TData extends RowData>(
  gridProp: DataGridInstance<TData, unknown> | undefined
) {
  const grid = useGridOrContext("DataGridDraftActions", gridProp)
  const draft = grid.atoms.editDraft
  useSyncExternalStore(
    (listener) => {
      const subscription = draft.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => draft.get(),
    () => draft.get()
  )
  const text: DataGridText = grid.getText()
  // cells a save left behind; shown until they are fixed or gone
  const [notSaved, setNotSaved] = useState(0)
  const issues = grid.getValidationIssues().length
  if (notSaved > issues) setNotSaved(issues)
  return {
    text,
    count: grid.getDraftChanges().length,
    notSaved,
    save: () => setNotSaved(grid.saveDraft().length),
    discard: () => {
      setNotSaved(0)
      grid.discardDraft()
    },
  }
}

/** Saving or cancelling the row being edited, and why a save was blocked. */
export function useRowEditActions<TData extends RowData>(
  gridProp: DataGridInstance<TData, unknown> | undefined
) {
  const grid = useGridOrContext("DataGridRowEditActions", gridProp)
  const { editingRow, editDraft } = grid.atoms
  useSyncExternalStore(
    (listener) => {
      const subscriptions = [
        editingRow.subscribe(() => listener()),
        editDraft.subscribe(() => listener()),
      ]
      return () => subscriptions.forEach((s) => s.unsubscribe())
    },
    () => editingRow.get(),
    () => editingRow.get()
  )
  const rowId = grid.getEditingRowId()
  const text: DataGridText = grid.getText()
  // set when a save was blocked by the row's cells; cleared once they are fixed
  const [blockedRow, setBlockedRow] = useState<string>()
  const invalidCells =
    rowId !== undefined &&
    grid.getValidationIssues().some((issue) => issue.rowId === rowId)
  if (blockedRow !== undefined && (blockedRow !== rowId || !invalidCells)) {
    setBlockedRow(undefined)
  }
  return {
    text,
    editing: rowId !== undefined,
    message:
      grid.getRowEditError() ??
      (blockedRow !== undefined ? text.rowHasInvalidCells : ""),
    save: () => {
      if (!grid.saveRowEdit()) setBlockedRow(rowId)
    },
    cancel: () => grid.cancelRowEdit(),
  }
}
