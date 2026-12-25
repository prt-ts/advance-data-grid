"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Badge,
  Button,
  DataGrid,
  InlineField,
  Page,
  Select,
} from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

const number = new Intl.NumberFormat("en-US")

export function HeaderTemplatesExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
  const [header, setHeader] = useState("title")
  return (
    <Page>
      <InlineField>
        Header
        <Select
          value={header}
          onChange={(event) => setHeader(event.target.value)}
        >
          <option value="title">Title and description</option>
          <option value="groupPanel">With the Group Panel below</option>
          <option value="composed">Composed by the example</option>
        </Select>
      </InlineField>
      <DataGrid
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowSelection
        title="Orders"
        description={({ rows }) =>
          rows && rows.shown < rows.total
            ? `${number.format(rows.shown)} of ${number.format(rows.total)} orders match`
            : "What was ordered, for how much, and when"
        }
        groupPanel={header === "groupPanel"}
        csvExport
        quickSearch
        advancedFilter
        toolbar={
          header === "composed"
            ? ({ grid, parts }) => {
                const ticked = grid.getSelectedRowIds().length
                return (
                  <>
                    {parts.quickSearch}
                    {parts.advancedFilter}
                    {parts.title}
                    {ticked ? (
                      <>
                        <Badge>{number.format(ticked)} ticked</Badge>
                        <Button onClick={() => grid.clearRowSelection()}>
                          Clear
                        </Button>
                      </>
                    ) : null}
                    {parts.exportMenu}
                  </>
                )
              }
            : undefined
        }
      />
    </Page>
  )
}
