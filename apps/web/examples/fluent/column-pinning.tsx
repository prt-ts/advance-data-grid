"use client"

import { DataGrid } from "@prt-ts/advance-data-grid/fluent"
import { makeSampleRows } from "@workspace/sample-data"
import { useMemo } from "react"

import { orderColumns } from "@/examples/data/orders"

export function ColumnPinning() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  return (
    <DataGrid
      aria-label="Sample orders with pinned columns"
      data={rows}
      columns={orderColumns}
      getRowId={(row) => row.id}
      initialState={{
        columnPinning: { start: ["id", "product"], end: ["status"] },
      }}
      style={{ flex: 1, minHeight: 320 }}
    />
  )
}
