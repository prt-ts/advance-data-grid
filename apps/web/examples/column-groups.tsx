"use client"

import { DataGrid } from "@prt-ts/advance-data-grid"
import { useMemo } from "react"

import { makeStores, storeSalesColumns } from "@/examples/data/store-sales"

export function ColumnGroupsExample() {
  const rows = useMemo(() => makeStores(500), [])
  return (
    <DataGrid
      aria-label="Monthly sales by store"
      data={rows}
      columns={storeSalesColumns}
      getRowId={(row) => row.id}
      initialState={{
        columnPinning: { start: ["store", "city"], end: ["year"] },
      }}
      className="min-h-80 flex-1"
    />
  )
}
