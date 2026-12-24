"use client"

import { DataGrid } from "@prt-ts/advance-data-grid/fluent"
import { useMemo } from "react"

import { makeStores, storeSalesColumns } from "@/examples/data/store-sales"

export function ColumnGroups() {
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
      style={{ flex: 1, minHeight: 320 }}
    />
  )
}
