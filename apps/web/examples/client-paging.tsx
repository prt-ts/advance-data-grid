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
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

export function ClientPagingExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  return (
    <DataGrid
      aria-label="Orders in pages"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      enablePagination
      initialState={{ pagination: { pageIndex: 0, pageSize: 50 } }}
      pageSizeOptions={[25, 50, 100, 250]}
      enableRowSelection
      enableColumnSelection
      quickSearch
      statusBar
    />
  )
}
