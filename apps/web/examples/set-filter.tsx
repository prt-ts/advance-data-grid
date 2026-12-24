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

const setFilterColumns = new Set([
  "product",
  "quantity",
  "orderedOn",
  "inStock",
])

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
    // Status is a select column, which opens a Set Filter by default.
    ...(setFilterColumns.has(field.key) ? { filter: "set" } : {}),
  })),
]

const initialFilters: ColumnFiltersState = [
  { id: "status", value: { kind: "set", values: ["Pending", "Shipped"] } },
]

export function SetFilterExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [columnFilters, setColumnFilters] =
    useState<ColumnFiltersState>(initialFilters)
  return (
    <Page>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
      />
      <Section aria-labelledby="set-filter-model">
        <Heading id="set-filter-model">
          Filter state the consumer receives
        </Heading>
        <Code tabIndex={0}>{JSON.stringify(columnFilters, null, 2)}</Code>
      </Section>
    </Page>
  )
}
