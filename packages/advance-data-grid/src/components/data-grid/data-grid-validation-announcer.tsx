"use client"

import { useState, useSyncExternalStore, type CSSProperties } from "react"

import type { EditDraftState } from "@/headless/edit-draft-feature"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"
import { columnLabel } from "@/components/data-grid/data-grid-header-filter"

const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
}

type Errors = NonNullable<EditDraftState["errors"]>

// the newest error that wasn't there before
function newError(grid: AnyDataGrid, before: Errors, after: Errors) {
  let message = ""
  for (const [rowId, row] of Object.entries(after)) {
    for (const [columnId, error] of Object.entries(row)) {
      if (before[rowId]?.[columnId] === error) continue
      const column = grid.getColumn(columnId)
      message = grid.getText().invalidCell({
        column: column ? columnLabel(column) : columnId,
        error,
      })
    }
  }
  return message
}

/** Announces validation errors as they appear. */
export function DataGridValidationAnnouncer({ grid }: { grid: AnyDataGrid }) {
  const draft = grid.atoms.editDraft
  const errors = useSyncExternalStore(
    (listener) => {
      const subscription = draft.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => draft.get()?.errors,
    () => draft.get()?.errors
  )
  const [announced, setAnnounced] = useState<{
    errors: Errors | undefined
    message: string
  }>({ errors, message: "" })
  if (announced.errors !== errors) {
    const message = newError(grid, announced.errors ?? {}, errors ?? {})
    setAnnounced({ errors, message: message || announced.message })
  }
  return (
    <div
      aria-live="polite"
      aria-atomic
      data-slot="data-grid-validation-announcer"
      style={visuallyHidden}
    >
      {announced.message}
    </div>
  )
}
