"use client"

import {
  DataGrid,
  type AdvancedFilterModel,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import type { ColumnFiltersState } from "@tanstack/react-table"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

// Lamps with more than 40 ordered, or anything cancelled.
const initialAdvancedFilter: AdvancedFilterModel = {
  kind: "group",
  join: "or",
  children: [
    {
      kind: "group",
      join: "and",
      children: [
        {
          kind: "condition",
          columnId: "product",
          condition: "contains",
          values: ["lamp"],
        },
        {
          kind: "condition",
          columnId: "quantity",
          condition: "greaterThan",
          values: [40],
        },
      ],
    },
    {
      kind: "condition",
      columnId: "status",
      condition: "equals",
      values: ["cancelled"],
    },
  ],
}

const storageKey = "advance-data-grid:advanced-filter"

export function AdvancedFilterExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [advancedFilter, setAdvancedFilter] =
    useState<AdvancedFilterModel | null>(initialAdvancedFilter)
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [saved, setSaved] = useState(false)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <DataGrid
        aria-label="Sample orders"
        advancedFilter
        quickSearch
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ advancedFilter, columnFilters }}
        onAdvancedFilterChange={setAdvancedFilter}
        onColumnFiltersChange={setColumnFilters}
        className="min-h-80 flex-1"
      />
      <div className="grid shrink-0 gap-4 md:grid-cols-2">
        <section
          aria-labelledby="advanced-filter-model"
          className="flex min-w-0 flex-col gap-2"
        >
          <div className="flex items-center gap-2">
            <h2 id="advanced-filter-model" className="text-sm font-medium">
              Advanced Filter state the consumer receives
            </h2>
            <Button
              size="sm"
              variant="outline"
              className="ms-auto"
              onClick={() => {
                localStorage.setItem(storageKey, JSON.stringify(advancedFilter))
                setSaved(true)
              }}
            >
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!saved}
              onClick={() => {
                const stored = localStorage.getItem(storageKey)
                if (stored) setAdvancedFilter(JSON.parse(stored))
              }}
            >
              Restore saved
            </Button>
          </div>
          <pre
            tabIndex={0}
            className="max-h-48 overflow-auto rounded-lg border border-border bg-muted p-3 text-xs"
          >
            {JSON.stringify(advancedFilter, null, 2)}
          </pre>
        </section>
        <section
          aria-labelledby="advanced-filter-rules"
          className="flex flex-col gap-2 text-sm"
        >
          <h2 id="advanced-filter-rules" className="font-medium">
            How filters combine
          </h2>
          <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
            <li>
              A row shows only when it passes every column filter, the quick
              search and the Advanced Filter.
            </li>
            <li>
              Inside the Advanced Filter, each group joins its conditions and
              nested groups with AND or OR.
            </li>
            <li>
              Unfinished conditions and empty groups are ignored, so editing
              never hides every row.
            </li>
            <li>
              Clear filters (in the empty state) clears all three; the
              builder&apos;s Clear only clears the Advanced Filter.
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
