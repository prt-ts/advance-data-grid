"use client"

import {
  type ColumnFiltersState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Checkbox,
  Code,
  DataGrid,
  Heading,
  InlineField,
  Page,
  Section,
} from "@/examples/ui"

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
    <Page>
      <InlineField>
        <Checkbox
          checked={filterRow}
          onChange={(event) => setFilterRow(event.target.checked)}
        />
        Show the Filter Row
      </InlineField>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableFilterRow={filterRow}
        initialState={{ columnPinning: { start: ["id"], end: ["status"] } }}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
      />
      <Section aria-labelledby="filter-row-model">
        <Heading id="filter-row-model">
          Filter state the consumer receives
        </Heading>
        <Code tabIndex={0}>{JSON.stringify(columnFilters, null, 2)}</Code>
      </Section>
    </Page>
  )
}
