"use client"

import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type GroupingState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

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
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">Grouped by:</span>
        <output aria-live="polite" className="font-medium">
          {grouping.length
            ? grouping.map((id) => headers.get(id) ?? id).join(", then ")
            : "nothing"}
        </output>
        <button
          type="button"
          onClick={() => setGrouping(["status", "inStock"])}
          className="h-8 rounded-md border border-border px-2"
        >
          Group by status and stock
        </button>
        <button
          type="button"
          onClick={() => setGrouping([])}
          className="h-8 rounded-md border border-border px-2"
        >
          Clear grouping
        </button>
      </div>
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
        className="min-h-80 flex-1"
      />
    </div>
  )
}
