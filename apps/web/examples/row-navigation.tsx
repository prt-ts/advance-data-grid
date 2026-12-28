"use client"

import type { DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { DataGrid, Note, Page } from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

export function RowNavigationExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
  const [opened, setOpened] = useState<SampleRow | null>(null)
  return (
    <Page>
      <Note aria-live="polite">
        {opened
          ? `Opened order ${opened.id}: ${opened.product}, ${opened.status}.`
          : "Click a row, or move to it with the arrow keys and press Enter. An app would open the order's page here."}
      </Note>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        navigationMode="row"
        onRowActivate={(row) => setOpened(row.original)}
        enableRowSelection
      />
    </Page>
  )
}
