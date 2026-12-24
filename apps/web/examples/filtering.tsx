"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import type { ColumnFiltersState } from "@tanstack/react-table"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { Code, DataGrid, Heading, Page, Section } from "@/examples/ui"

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
    <Page>
      <DataGrid
        aria-label="Sample orders"
        quickSearch
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
      />
      <Section aria-labelledby="filter-model">
        <Heading id="filter-model">Filter state the consumer receives</Heading>
        <Code tabIndex={0}>{JSON.stringify(columnFilters, null, 2)}</Code>
      </Section>
    </Page>
  )
}
