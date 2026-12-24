"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import {
  GridContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRowEditActionsProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** Save row and Cancel buttons for the row being edited, with the reason a save was blocked (Row Editing Mode). */
export const DataGridRowEditActions = forwardRef(
  function DataGridRowEditActions<TData extends RowData = RowData>({
    grid: gridProp,
    className,
    ...props
  }: DataGridRowEditActionsProps<TData>) {
    const contextGrid = useContext(GridContext)
    const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
    if (!grid) {
      throw new Error(
        "DataGridRowEditActions needs a grid prop outside <DataGridRoot>."
      )
    }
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
    const text = grid.getText()
    // set when a save was blocked by the row's cells; cleared once they are fixed
    const [blockedRow, setBlockedRow] = useState<string>()
    const invalidCells =
      rowId !== undefined &&
      grid.getValidationIssues().some((issue) => issue.rowId === rowId)
    if (blockedRow !== undefined && (blockedRow !== rowId || !invalidCells)) {
      setBlockedRow(undefined)
    }
    const message =
      grid.getRowEditError() ??
      (blockedRow !== undefined ? text.rowHasInvalidCells : "")
    return (
      <div
        role="group"
        aria-label={text.rowEditActions}
        data-slot="data-grid-row-edit-actions"
        className={cn("flex items-center gap-2 text-sm", className)}
        {...props}
      >
        <span
          aria-live="polite"
          className="text-destructive"
          data-slot="data-grid-row-edit-error"
        >
          {message}
        </span>
        <Button
          size="sm"
          disabled={rowId === undefined}
          onClick={() => {
            if (!grid.saveRowEdit()) setBlockedRow(rowId)
          }}
        >
          {text.saveRow}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={rowId === undefined}
          onClick={() => grid.cancelRowEdit()}
        >
          {text.cancelRowEdit}
        </Button>
      </div>
    )
  }
)
