"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo } from "react"

import { DataGrid } from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

export function BasicGridExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  return (
    <DataGrid
      aria-label="Sample orders"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
    />
  )
}
