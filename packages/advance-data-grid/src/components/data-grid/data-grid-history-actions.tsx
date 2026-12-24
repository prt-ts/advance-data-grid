"use client"

import type { RowData } from "@tanstack/react-table"
import { Redo2, Undo2 } from "lucide-react"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useHistoryActions } from "@/shared/use-edit-actions"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridHistoryActionsProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** Undo and Redo buttons for the Grid's Edit Transactions. */
export const DataGridHistoryActions = forwardRef(
  function DataGridHistoryActions<TData extends RowData = RowData>({
    grid,
    className,
    ...props
  }: DataGridHistoryActionsProps<TData>) {
    const { text, canUndo, canRedo, undo, redo } = useHistoryActions(grid)
    return (
      <div
        role="group"
        aria-label={text.historyActions}
        data-slot="data-grid-history-actions"
        className={cn("flex items-center gap-1", className)}
        {...props}
      >
        <Button
          size="icon-sm"
          variant="ghost"
          focusableWhenDisabled
          className="data-disabled:pointer-events-none data-disabled:opacity-50"
          aria-label={text.undo}
          title={text.undo}
          disabled={!canUndo}
          onClick={undo}
        >
          <Undo2 aria-hidden className="rtl:-scale-x-100" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          focusableWhenDisabled
          className="data-disabled:pointer-events-none data-disabled:opacity-50"
          aria-label={text.redo}
          title={text.redo}
          disabled={!canRedo}
          onClick={redo}
        >
          <Redo2 aria-hidden className="rtl:-scale-x-100" />
        </Button>
      </div>
    )
  }
)
