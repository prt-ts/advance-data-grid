"use client"

import { Subscribe, type SortingState } from "@tanstack/react-table"
import { useState, type CSSProperties } from "react"

import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"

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

// English for now; the translatable text table should own these strings.
function describeSorting(grid: AnyDataGrid, sorting: SortingState) {
  if (!sorting.length) return "Sort removed"
  const parts = sorting.map((sort) => {
    const header = grid.getColumn(sort.id)?.columnDef.header
    const name = typeof header === "string" ? header : sort.id
    return `${name} ${sort.desc ? "descending" : "ascending"}`
  })
  return `Sorted by ${parts.join(", then ")}`
}

function SortAnnouncement({
  grid,
  sorting,
}: {
  grid: AnyDataGrid
  sorting: SortingState
}) {
  const key = sorting.map((sort) => `${sort.id}:${sort.desc}`).join()
  const [announced, setAnnounced] = useState({ key, message: "" })
  if (announced.key !== key) {
    setAnnounced({ key, message: describeSorting(grid, sorting) })
  }
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic
      data-slot="data-grid-sort-announcer"
      style={visuallyHidden}
    >
      {announced.message}
    </div>
  )
}

export function DataGridSortAnnouncer({ grid }: { grid: AnyDataGrid }) {
  return (
    <Subscribe source={grid.atoms.sorting}>
      {(sorting) => <SortAnnouncement grid={grid} sorting={sorting} />}
    </Subscribe>
  )
}
