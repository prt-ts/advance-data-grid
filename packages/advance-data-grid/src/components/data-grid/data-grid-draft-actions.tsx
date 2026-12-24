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

export interface DataGridDraftActionsProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** The Draft's change count with Save and Discard buttons (batch Commit Mode). */
export const DataGridDraftActions = forwardRef(function DataGridDraftActions<
  TData extends RowData = RowData,
>({ grid: gridProp, className, ...props }: DataGridDraftActionsProps<TData>) {
  const contextGrid = useContext(GridContext)
  const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
  if (!grid) {
    throw new Error(
      "DataGridDraftActions needs a grid prop outside <DataGridRoot>."
    )
  }
  const draft = grid.atoms.editDraft
  useSyncExternalStore(
    (listener) => {
      const subscription = draft.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => draft.get(),
    () => draft.get()
  )
  const count = grid.getDraftChanges().length
  const text = grid.getText()
  // cells a save left behind; shown until they are fixed or gone
  const [notSaved, setNotSaved] = useState(0)
  const issues = grid.getValidationIssues().length
  if (notSaved > issues) setNotSaved(issues)
  const blocked = notSaved
  return (
    <div
      role="group"
      aria-label={text.draftActions}
      data-slot="data-grid-draft-actions"
      className={cn("flex items-center gap-2 text-sm", className)}
      {...props}
    >
      <span
        aria-live="polite"
        className="text-muted-foreground tabular-nums"
        data-slot="data-grid-draft-count"
      >
        {text.draftChangeCount({ count })}
      </span>
      <span
        aria-live="polite"
        className="text-destructive"
        data-slot="data-grid-draft-not-saved"
      >
        {blocked ? text.draftNotSaved({ count: blocked }) : ""}
      </span>
      <Button
        size="sm"
        disabled={!count}
        onClick={() => setNotSaved(grid.saveDraft().length)}
      >
        {text.saveDraft}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={!count}
        onClick={() => {
          setNotSaved(0)
          grid.discardDraft()
        }}
      >
        {text.discardDraft}
      </Button>
    </div>
  )
})
