"use client"

import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

// Delivered and cancelled orders are read-only.
const isOpen = (row: SampleRow) =>
  row.status !== "Delivered" && row.status !== "Cancelled"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "status", header: "Status", dataType: "select", size: 120 },
  {
    accessorKey: "product",
    header: "Product",
    size: 170,
    editable: (cell) => isOpen(cell.row.original),
  },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 120,
    editable: (cell) => isOpen(cell.row.original),
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 130,
    editable: true,
  },
  { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
]

const describe = (transaction: EditTransaction) =>
  transaction.changes
    .map(
      (change) =>
        `${change.rowId} ${change.columnId}: ${String(change.oldValue)} → ${String(change.newValue)}`
    )
    .join(", ")

export function EditingExample() {
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [log, setLog] = useState<EditTransaction[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        onEditTransaction={(transaction) => {
          setLog((old) => [transaction, ...old].slice(0, 5))
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }}
        className="min-h-80 flex-1"
      />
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
        Press Enter or F2, double-click, or just type to edit Product, Quantity
        or Price. Enter and Tab save and move on, Escape cancels. Product and
        Quantity are read-only on delivered and cancelled orders.
      </p>
    </div>
  )
}
