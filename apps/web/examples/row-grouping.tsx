"use client"

import {
  functionalUpdate,
  type DataGridColumnDef,
  type GroupingState,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { Button, Controls, DataGrid, Muted, Page, Strong } from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableGrouping: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const headers = new Map<string, string>(
  sampleFields.map((field) => [field.key, field.header])
)

export function RowGroupingExample() {
  const rows = useMemo(() => makeSampleRows(50_000), [])
  const [grouping, setGrouping] = useState<GroupingState>(["status"])
  return (
    <Page>
      <Controls>
        <Muted>Grouped by:</Muted>
        <Strong aria-live="polite">
          {grouping.length
            ? grouping.map((id) => headers.get(id) ?? id).join(", then ")
            : "nothing"}
        </Strong>
        <Button onClick={() => setGrouping(["status", "inStock"])}>
          Group by status and stock
        </Button>
        <Button onClick={() => setGrouping([])}>Clear grouping</Button>
      </Controls>
      <DataGrid
        aria-label="Grouped orders"
        groupPanel
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ grouping }}
        onGroupingChange={(updater) =>
          setGrouping((old) => functionalUpdate(updater, old))
        }
      />
    </Page>
  )
}
