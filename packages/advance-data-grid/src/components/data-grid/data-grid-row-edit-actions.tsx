"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useRowEditActions } from "@/shared/use-edit-actions"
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
    grid,
    className,
    ...props
  }: DataGridRowEditActionsProps<TData>) {
    const { text, editing, message, save, cancel } = useRowEditActions(grid)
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
        <Button size="sm" disabled={!editing} onClick={save}>
          {text.saveRow}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!editing}
          onClick={cancel}
        >
          {text.cancelRowEdit}
        </Button>
      </div>
    )
  }
)
