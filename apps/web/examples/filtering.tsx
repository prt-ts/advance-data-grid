"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import type { ColumnFiltersState } from "@tanstack/react-table"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const initialFilters: ColumnFiltersState = [
  {
    id: "quantity",
    value: {
      kind: "condition",
      join: "and",
      conditions: [{ condition: "between", values: [10, 50] }],
    },
  },
]

export function FilteringExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [columnFilters, setColumnFilters] =
    useState<ColumnFiltersState>(initialFilters)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <DataGrid
        aria-label="Sample orders"
        quickSearch
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
        className="min-h-80 flex-1"
      />
      <section
        aria-labelledby="filter-model"
        className="flex shrink-0 flex-col gap-2"
      >
        <h2 id="filter-model" className="text-sm font-medium">
          Filter state the consumer receives
        </h2>
        <pre
          tabIndex={0}
          className="max-h-48 overflow-auto rounded-lg border border-border bg-muted p-3 text-xs"
        >
          {JSON.stringify(columnFilters, null, 2)}
        </pre>
      </section>
    </div>
  )
}
