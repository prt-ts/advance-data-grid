"use client"

import type { DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  exportToCsv,
  type ExportOptions,
  type ExportRowScope,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Button,
  Checkbox,
  Code,
  Controls,
  DataGridBody,
  DataGridCsvExportMenu,
  DataGridHeader,
  DataGridRoot,
  Field,
  InlineField,
  Input,
  Muted,
  Page,
  Select,
  useDataGrid,
  useRowSelectionColumn,
} from "@/examples/ui"

const dataColumns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "product", header: "Product", size: 160 },
  {
    id: "pricing",
    header: "Pricing",
    columns: [
      { accessorKey: "quantity", header: "Quantity", dataType: "number" },
      { accessorKey: "price", header: "Price", dataType: "currency" },
      { accessorKey: "discount", header: "Discount", dataType: "percent" },
    ],
  },
  {
    id: "fulfilment",
    header: "Fulfilment",
    columns: [
      { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
      { accessorKey: "inStock", header: "In stock", dataType: "boolean" },
      { accessorKey: "status", header: "Status", dataType: "select" },
    ],
  },
]

export function CsvExportExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
  const selectionColumn = useRowSelectionColumn<SampleRow>()
  const columns = useMemo(
    () => [selectionColumn, ...dataColumns],
    [selectionColumn]
  )
  const [search, setSearch] = useState("")
  const [hideDiscount, setHideDiscount] = useState(true)
  const [options, setOptions] = useState<ExportOptions>({
    values: "formatted",
    columns: "visible",
    includeColumnGroups: true,
  })
  const [preview, setPreview] = useState("")

  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    enableRowSelection: true,
    state: {
      columnFilters: search ? [{ id: "product", value: search }] : [],
      columnVisibility: { discount: !hideDiscount },
    },
  })

  const showPreview = (scope: ExportRowScope) => {
    const lines = exportToCsv(grid, { ...options, rows: scope }).split("\r\n")
    const shown = lines.slice(0, 8)
    if (lines.length > shown.length) {
      shown.push(
        `… ${(lines.length - shown.length).toLocaleString()} more lines`
      )
    }
    setPreview(shown.join("\n"))
  }

  return (
    <Page>
      <Controls>
        <Field>
          Product contains
          <Input
            value={search}
            placeholder="e.g. Lamp"
            onChange={(event) => setSearch(event.target.value)}
          />
        </Field>
        <Field>
          Values
          <Select
            value={options.values}
            onChange={(event) =>
              setOptions({
                ...options,
                values: event.target.value as ExportOptions["values"],
              })
            }
          >
            <option value="formatted">As displayed</option>
            <option value="raw">Raw</option>
          </Select>
        </Field>
        <InlineField>
          <Checkbox
            checked={hideDiscount}
            onChange={(event) => setHideDiscount(event.target.checked)}
          />
          Hide the Discount column
        </InlineField>
        <InlineField>
          <Checkbox
            checked={options.columns === "all"}
            onChange={(event) =>
              setOptions({
                ...options,
                columns: event.target.checked ? "all" : "visible",
              })
            }
          />
          Export hidden columns
        </InlineField>
        <InlineField>
          <Checkbox
            checked={options.includeColumnGroups}
            onChange={(event) =>
              setOptions({
                ...options,
                includeColumnGroups: event.target.checked,
              })
            }
          />
          Column Group headers
        </InlineField>
      </Controls>
      <Controls>
        <DataGridCsvExportMenu grid={grid} fileName="orders.csv" {...options} />
        <Muted>Preview from code:</Muted>
        {(["all", "visible", "selected"] as const).map((scope) => (
          <Button key={scope} onClick={() => showPreview(scope)}>
            {scope[0]?.toUpperCase() + scope.slice(1)} rows
          </Button>
        ))}
      </Controls>
      <DataGridRoot grid={grid} aria-label="Sample orders">
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      {preview && (
        <Code role="region" aria-label="CSV preview" tabIndex={0}>
          {preview}
        </Code>
      )}
    </Page>
  )
}
