"use client"

import type { RowData } from "@tanstack/react-table"
import { Redo2, Undo2 } from "lucide-react"
import { useContext, useSyncExternalStore, type ComponentProps } from "react"

import type { EditHistoryAction } from "@/headless/edit-history-feature"
import type { DataGridInstance } from "@/headless/features"
import {
  GridContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { FocusContext } from "@/components/data-grid/data-grid-focus"
import { Button } from "@/components/ui/button"
import { sharedSubscribe } from "@/lib/shared-subscribe"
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
    grid: gridProp,
    className,
    ...props
  }: DataGridHistoryActionsProps<TData>) {
    const contextGrid = useContext(GridContext)
    const focus = useContext(FocusContext)
    const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
    if (!grid) {
      throw new Error(
        "DataGridHistoryActions needs a grid prop outside <DataGridRoot>."
      )
    }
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
    const text = grid.getText()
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
          disabled={available[0] === "0"}
          onClick={() => step("undo")}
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
          disabled={available[1] === "0"}
          onClick={() => step("redo")}
        >
          <Redo2 aria-hidden className="rtl:-scale-x-100" />
        </Button>
      </div>
    )
  }
)
