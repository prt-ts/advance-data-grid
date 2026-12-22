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

function describeSorting(grid: AnyDataGrid, sorting: SortingState) {
  const text = grid.getText()
  if (!sorting.length) return text.sortRemoved
  const columns = sorting.map((sort) => {
    const header = grid.getColumn(sort.id)?.columnDef.header
    const column = typeof header === "string" ? header : sort.id
    return sort.desc
      ? text.sortDescending({ column })
      : text.sortAscending({ column })
  })
  return text.sortedBy({ columns })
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
