"use client"

import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { DataGridChart } from "@prt-ts/advance-data-grid/charts"
import { downloadExcel } from "@prt-ts/advance-data-grid/excel"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "product", header: "Product", size: 170, editable: true },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 110,
    editable: true,
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 120,
    editable: true,
  },
  { accessorKey: "status", header: "Status", size: 120 },
]

export function CellMenuExample() {
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [builtIns, setBuiltIns] = useState(true)
  const [opened, setOpened] = useState<string | null>(null)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={builtIns}
          onChange={(event) => setBuiltIns(event.target.checked)}
        />
        Show built-in items
      </label>
      <DataGrid
        aria-label="Sample orders"
        className="min-h-80 flex-1"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        chart={DataGridChart}
        excelExport={(grid, options) =>
          downloadExcel(grid, { ...options, fileName: "orders.xlsx" })
        }
        cellMenuItems={(items, { cell }) => [
          {
            id: "openOrder",
            label: `Open order ${cell.row.id}`,
            group: "order",
            onSelect: () => setOpened(cell.row.id),
          },
          ...(builtIns ? items : []),
        ]}
        onEditTransaction={(transaction) =>
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }
      />
      <p aria-live="polite" className="text-sm">
        Last opened order: {opened ?? "none"}
      </p>
      <p className="text-sm text-muted-foreground">
        Right-click a cell, or focus one and press Shift+F10 or the Menu key.
        Right-clicking inside a selected Cell Range keeps it, so Copy takes the
        whole range; right-clicking elsewhere moves focus to that cell first.
        Escape closes the menu and returns focus to the cell. Select a few
        Quantity or Price cells and choose Chart range to chart them below the
        grid.
      </p>
    </div>
  )
}
