"use client"

import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type SortingState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableSorting: false },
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

export function SortingExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [sorting, setSorting] = useState<SortingState>([
    { id: "status", desc: false },
  ])
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">Sorted by:</span>
        <output aria-live="polite" className="font-medium">
          {sorting.length
            ? sorting
                .map(
                  (sort) =>
                    `${headers.get(sort.id) ?? sort.id} ${sort.desc ? "descending" : "ascending"}`
                )
                .join(", then ")
            : "nothing"}
        </output>
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted disabled:opacity-50"
          disabled={!sorting.length}
          onClick={() => setSorting([])}
        >
          Clear sort
        </button>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ sorting }}
        onSortingChange={(updater) =>
          setSorting((old) => functionalUpdate(updater, old))
        }
        className="h-[480px]"
      />
      <p className="text-sm text-muted-foreground">
        Click a header to sort; Shift-click to add a column. The Order column
        cannot be sorted.
      </p>
    </div>
  )
}
