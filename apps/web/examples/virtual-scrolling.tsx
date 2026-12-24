"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { useMemo } from "react"

import { DataGrid } from "@/examples/ui"

interface Coordinate {
  index: number
}

const columns: DataGridColumnDef<Coordinate>[] = Array.from(
  { length: 100 },
  (_, column) => ({
    id: `column-${column + 1}`,
    header: `Column ${column + 1}`,
    size: 120,
    accessorFn: (row: Coordinate) => `R${row.index + 1} C${column + 1}`,
  })
)

export function VirtualScrollingExample() {
  const rows = useMemo(
    () => Array.from({ length: 100_000 }, (_, index) => ({ index })),
    []
  )
  return (
    <DataGrid
      aria-label="100,000 rows by 100 columns"
      data={rows}
      columns={columns}
    />
  )
}
