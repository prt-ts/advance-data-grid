"use client"

import {
  type AdvancedFilterModel,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/headless"
import type { ColumnFiltersState } from "@tanstack/react-table"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  BulletList,
  Button,
  Code,
  Columns,
  Controls,
  DataGrid,
  Heading,
  Page,
  Section,
} from "@/examples/ui"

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
    <Page>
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
      />
      <Columns>
        <Section aria-labelledby="advanced-filter-model">
          <Controls>
            <Heading id="advanced-filter-model">
              Advanced Filter state the consumer receives
            </Heading>
            <Button
              onClick={() => {
                localStorage.setItem(storageKey, JSON.stringify(advancedFilter))
                setSaved(true)
              }}
            >
              Save
            </Button>
            <Button
              disabled={!saved}
              onClick={() => {
                const stored = localStorage.getItem(storageKey)
                if (stored) setAdvancedFilter(JSON.parse(stored))
              }}
            >
              Restore saved
            </Button>
          </Controls>
          <Code tabIndex={0}>{JSON.stringify(advancedFilter, null, 2)}</Code>
        </Section>
        <Section aria-labelledby="advanced-filter-rules">
          <Heading id="advanced-filter-rules">How filters combine</Heading>
          <BulletList>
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
          </BulletList>
        </Section>
      </Columns>
    </Page>
  )
}
