"use client"

import { DataGrid } from "@prt-ts/advance-data-grid"
import { makeSampleRows } from "@workspace/sample-data"
import { useMemo } from "react"

import { orderColumns } from "@/examples/data/orders"

export function BasicGridExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  return (
    <DataGrid
      aria-label="Sample orders"
      data={rows}
      columns={orderColumns}
      getRowId={(row) => row.id}
      className="min-h-80 flex-1"
    />
  )
}
