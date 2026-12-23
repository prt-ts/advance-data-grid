"use client"

import {
  applyEditTransactionToRows,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type EditTransaction,
  type GridCellEditor,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

import { Button } from "@/components/ui/button"

const toInputDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

const dateEditor: GridCellEditor<SampleRow> = {
  component: ({ value, label, onValueChange }) => (
    <input
      type="date"
      aria-label={label}
      className="w-full bg-transparent outline-none"
      defaultValue={value instanceof Date ? toInputDate(value) : ""}
      onChange={(event) => {
        const [year, month, day] = event.target.value.split("-").map(Number)
        if (year && month && day) onValueChange(new Date(year, month - 1, day))
      }}
    />
  ),
}

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, editable: false },
  { accessorKey: "product", header: "Product", size: 170 },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 110,
  },
  { accessorKey: "price", header: "Price", dataType: "currency", size: 120 },
  {
    accessorKey: "orderedOn",
    header: "Ordered on",
    dataType: "date",
    cellEditor: dateEditor,
    size: 140,
  },
  { accessorKey: "status", header: "Status", dataType: "select", size: 110 },
]

const describe = (transaction: EditTransaction) =>
  `${transaction.changes.length} cells: ${transaction.changes
    .slice(0, 4)
    .map(
      (change) =>
        `${change.rowId} ${change.columnId} → ${
          change.newValue instanceof Date
            ? change.newValue.toLocaleDateString()
            : String(change.newValue)
        }`
    )
    .join(", ")}${transaction.changes.length > 4 ? ", …" : ""}`

export function FillHandleExample() {
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [log, setLog] = useState<EditTransaction[]>([])

  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    enableFillHandle: true,
    // shipped orders are locked: a fill skips their cells
    defaultColumn: {
      editable: (cell) => cell.row.original.status !== "Shipped",
    },
    onEditTransaction: (transaction) => {
      setLog((old) => [transaction, ...old].slice(0, 5))
      setRows((old) =>
        applyEditTransactionToRows(old, transaction, (row) => row.id)
      )
    },
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button
          variant="outline"
          size="sm"
          disabled={!grid.getCanUndo()}
          onClick={() => grid.undo()}
        >
          Undo
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!grid.getCanRedo()}
          onClick={() => grid.redo()}
        >
          Redo
        </Button>
      </div>
      <DataGridRoot
        grid={grid}
        aria-label="Sample orders"
        className="min-h-80 flex-1"
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <div className="text-sm">
        <h2 className="font-medium">Edit Transactions received</h2>
        <ol aria-live="polite" className="text-muted-foreground">
          {log.length === 0 ? (
            <li>none yet</li>
          ) : (
            log.map((transaction, index) => (
              <li key={log.length - index}>
                {transaction.source}: {describe(transaction)}
              </li>
            ))
          )}
        </ol>
      </div>
      <p className="text-sm text-muted-foreground">
        Select cells, then drag the square on the range&apos;s corner up, down,
        left or right. Two numbers or dates with a steady step continue the
        series (1, 2 → 3, 4; Jan 15, Feb 15 → Mar 15); anything else is copied.
        Shipped orders are locked and skipped. Each fill is one Edit
        Transaction, so Ctrl/Cmd+Z undoes it in one step; Escape cancels a drag.
      </p>
    </div>
  )
}
