"use client"

import { DataGrid } from "@prt-ts/advance-data-grid"
import { useMemo } from "react"

import { coordinateColumns, makeCoordinates } from "@/examples/data/coordinates"

export function VirtualScrollingExample() {
  const rows = useMemo(() => makeCoordinates(), [])
  return (
    <DataGrid
      aria-label="100,000 rows by 100 columns"
      data={rows}
      columns={coordinateColumns}
      className="min-h-80 flex-1"
    />
  )
}
