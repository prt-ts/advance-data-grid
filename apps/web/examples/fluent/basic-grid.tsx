"use client"

import { DataGrid } from "@prt-ts/advance-data-grid/fluent"
import { makeSampleRows } from "@workspace/sample-data"
import { useMemo } from "react"

import { orderColumns } from "@/examples/data/orders"

export function BasicGrid() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  return (
    <DataGrid
      aria-label="Sample orders"
      data={rows}
      columns={orderColumns}
      getRowId={(row) => row.id}
      style={{ flex: 1, minHeight: 320 }}
    />
  )
}
