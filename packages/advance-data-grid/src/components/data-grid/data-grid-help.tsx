"use client"

import { lazy, Suspense } from "react"

import { useHelpOpen } from "@/shared/use-help-open"

// loaded when Help first opens
const DataGridHelpDialog = lazy(
  () => import("@/components/data-grid/data-grid-help-dialog")
)

/** The Help popup of the Grid around it. */
export function DataGridHelp() {
  const { grid, open, opened } = useHelpOpen()
  if (!opened) return null
  return (
    <Suspense fallback={null}>
      <DataGridHelpDialog grid={grid} open={open} opened={opened} />
    </Suspense>
  )
}
