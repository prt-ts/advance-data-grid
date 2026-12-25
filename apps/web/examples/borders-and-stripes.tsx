"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

import {
  Checkbox,
  Controls,
  DataGrid,
  InlineField,
  Note,
  Page,
  Select,
} from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "product", header: "Product", size: 180, editable: true },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 110,
    editable: true,
    aggregationFn: "sum",
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 120,
    editable: true,
  },
  {
    accessorKey: "status",
    header: "Status",
    dataType: "select",
    size: 140,
    editable: true,
    editorOptions: ["Pending", "Shipped", "Delivered", "Cancelled"],
  },
  {
    accessorKey: "orderedOn",
    header: "Ordered on",
    dataType: "date",
    size: 140,
    editable: true,
  },
  {
    accessorKey: "inStock",
    header: "In stock",
    dataType: "boolean",
    size: 100,
    editable: true,
  },
]

const rows = makeSampleRows(1_000)

export function BordersAndStripesExample() {
  const [bordered, setBordered] = useState(true)
  const [striped, setStriped] = useState<"none" | "rows" | "columns">("none")
  return (
    <Page>
      <Controls>
        <InlineField>
          <Checkbox
            checked={bordered}
            onChange={(event) => setBordered(event.target.checked)}
          />
          Border around every cell
        </InlineField>
        <InlineField>
          Stripes
          <Select
            value={striped}
            onChange={(event) =>
              setStriped(event.target.value as typeof striped)
            }
          >
            <option value="none">None</option>
            <option value="rows">Rows</option>
            <option value="columns">Columns</option>
          </Select>
        </InlineField>
      </Controls>
      <DataGrid
        aria-label="Orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        bordered={bordered}
        striped={striped === "none" ? undefined : striped}
        editOwnership="uncontrolled"
        enableRowSelection
        enableFilterRow
        grandTotalRow="bottom"
        initialState={{ columnPinning: { start: ["id"], end: [] } }}
      />
      <Note>
        Every column but Order can be edited: press Enter or just type. Borders
        and stripes can be used together.
      </Note>
    </Page>
  )
}
