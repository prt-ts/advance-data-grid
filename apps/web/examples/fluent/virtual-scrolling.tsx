"use client"

import { DataGrid } from "@prt-ts/advance-data-grid/fluent"
import { useMemo } from "react"

import { coordinateColumns, makeCoordinates } from "@/examples/data/coordinates"

export function VirtualScrolling() {
  const rows = useMemo(() => makeCoordinates(), [])
  return (
    <DataGrid
      aria-label="100,000 rows by 100 columns"
      data={rows}
      columns={coordinateColumns}
      style={{ flex: 1, minHeight: 320 }}
    />
  )
}
