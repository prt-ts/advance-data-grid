"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useDraftActions } from "@/shared/use-edit-actions"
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
>({ grid, className, ...props }: DataGridDraftActionsProps<TData>) {
  const { text, count, notSaved, save, discard } = useDraftActions(grid)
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
        {notSaved ? text.draftNotSaved({ count: notSaved }) : ""}
      </span>
      <Button size="sm" disabled={!count} onClick={save}>
        {text.saveDraft}
      </Button>
      <Button size="sm" variant="outline" disabled={!count} onClick={discard}>
        {text.discardDraft}
      </Button>
    </div>
  )
})
