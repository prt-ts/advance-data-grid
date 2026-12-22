"use client"

import {
  createRowSelectionColumn,
  DataGridBody,
  DataGridCsvExportMenu,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  exportToCsv,
  useDataGrid,
  type ExportOptions,
  type ExportRowScope,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  createRowSelectionColumn<SampleRow>(),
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

const controlClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"

export function CsvExportExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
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
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <label className="flex flex-col gap-1">
          Product contains
          <input
            className={controlClass}
            value={search}
            placeholder="e.g. Lamp"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          Values
          <select
            className={controlClass}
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
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={hideDiscount}
            onChange={(event) => setHideDiscount(event.target.checked)}
          />
          Hide the Discount column
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={options.columns === "all"}
            onChange={(event) =>
              setOptions({
                ...options,
                columns: event.target.checked ? "all" : "visible",
              })
            }
          />
          Export hidden columns
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={options.includeColumnGroups}
            onChange={(event) =>
              setOptions({
                ...options,
                includeColumnGroups: event.target.checked,
              })
            }
          />
          Column Group headers
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <DataGridCsvExportMenu grid={grid} fileName="orders.csv" {...options} />
        <span className="text-muted-foreground">Preview from code:</span>
        {(["all", "visible", "selected"] as const).map((scope) => (
          <button
            key={scope}
            type="button"
            className={controlClass}
            onClick={() => showPreview(scope)}
          >
            {scope[0]?.toUpperCase() + scope.slice(1)} rows
          </button>
        ))}
      </div>
      <DataGridRoot
        grid={grid}
        aria-label="Sample orders"
        className="min-h-80 flex-1"
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      {preview && (
        <pre
          role="region"
          aria-label="CSV preview"
          tabIndex={0}
          className="max-h-48 shrink-0 overflow-auto rounded-lg border border-border bg-muted p-3 text-xs"
        >
          {preview}
        </pre>
      )}
    </div>
  )
}
