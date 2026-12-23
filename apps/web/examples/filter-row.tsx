"use client"

import {
  DataGrid,
  type ColumnFiltersState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableFilterRow: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 210 : 160,
  })),
]

export function FilterRowExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [filterRow, setFilterRow] = useState(true)
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={filterRow}
          onChange={(event) => setFilterRow(event.target.checked)}
        />
        Show the Filter Row
      </label>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableFilterRow={filterRow}
        initialState={{ columnPinning: { start: ["id"], end: ["status"] } }}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
        className="min-h-80 flex-1"
      />
      <section
        aria-labelledby="filter-row-model"
        className="flex shrink-0 flex-col gap-2"
      >
        <h2 id="filter-row-model" className="text-sm font-medium">
          Filter state the consumer receives
        </h2>
        <pre
          tabIndex={0}
          className="max-h-40 overflow-auto rounded-lg border border-border bg-muted p-3 text-xs"
        >
          {JSON.stringify(columnFilters, null, 2)}
        </pre>
      </section>
    </div>
  )
}
