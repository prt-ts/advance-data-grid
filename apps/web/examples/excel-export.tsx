"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridExcelExport,
} from "@prt-ts/advance-data-grid"
import {
  downloadExcel,
  type ExcelExportOptions,
} from "@prt-ts/advance-data-grid/excel"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableGrouping: false },
  { accessorKey: "product", header: "Product", size: 180 },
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
      {
        accessorKey: "updatedAt",
        header: "Updated",
        dataType: "datetime",
        size: 200,
      },
      { accessorKey: "inStock", header: "In stock", dataType: "boolean" },
      { accessorKey: "status", header: "Status", dataType: "select" },
    ],
  },
]

const controlClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"

export function ExcelExportExample() {
  const rows = useMemo(() => makeSampleRows(5_000), [])
  const [values, setValues] = useState<ExcelExportOptions["values"]>("typed")
  const [exporting, setExporting] = useState(false)

  const excelExport: DataGridExcelExport<SampleRow> = async (grid, options) => {
    setExporting(true)
    try {
      await downloadExcel(grid, { ...options, values, fileName: "orders.xlsx" })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <label className="flex flex-col gap-1">
          Excel values
          <select
            className={controlClass}
            value={values}
            onChange={(event) =>
              setValues(event.target.value as ExcelExportOptions["values"])
            }
          >
            <option value="typed">Typed, with number formats</option>
            <option value="formatted">Text as displayed</option>
          </select>
        </label>
        <p className="text-muted-foreground" aria-live="polite">
          {exporting
            ? "Writing the Excel file…"
            : "Group, resize or pin columns, then export: the file keeps them."}
        </p>
      </div>
      <DataGrid
        aria-label="Sample orders"
        className="min-h-80 flex-1"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowSelection
        groupPanel
        initialState={{
          grouping: ["status"],
          columnPinning: { start: ["id"], end: [] },
        }}
        csvExport={{ fileName: "orders.csv" }}
        excelExport={excelExport}
      />
    </div>
  )
}
