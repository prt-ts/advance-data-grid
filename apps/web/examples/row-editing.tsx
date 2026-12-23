"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
  type RowValidator,
} from "@prt-ts/advance-data-grid"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  {
    accessorKey: "product",
    header: "Product",
    size: 170,
    editable: true,
    validate: (value) =>
      String(value ?? "").trim().length < 3 ? "Use at least 3 letters" : null,
  },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 120,
    editable: true,
    validate: (value) => (Number(value) < 1 ? "Order at least 1" : null),
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 130,
    editable: true,
  },
  {
    accessorKey: "discount",
    header: "Discount",
    dataType: "percent",
    size: 120,
    editable: true,
  },
  { accessorKey: "status", header: "Status", dataType: "select", size: 120 },
]

// a rule across columns: only checked when the row is saved
const bulkDiscountRule: RowValidator<SampleRow> = (row) =>
  row.discount > 0.3 && row.quantity < 10
    ? "Discounts over 30% need a quantity of 10 or more"
    : null

const describe = (transaction: EditTransaction) =>
  transaction.changes
    .map(
      (change) =>
        `${change.columnId}: ${String(change.oldValue)} → ${String(change.newValue)}`
    )
    .join(", ")

export function RowEditingExample() {
  const [rows] = useState(() => makeSampleRows(1_000))
  const [log, setLog] = useState<string[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        editOwnership="uncontrolled"
        editMode="row"
        validateRow={bulkDiscountRule}
        onEditTransaction={(transaction) =>
          setLog((old) =>
            [
              `${transaction.changes[0]?.rowId}: ${describe(transaction)}`,
              ...old,
            ].slice(0, 5)
          )
        }
        className="min-h-80 flex-1"
      />
      <div className="text-sm">
        <h2 className="font-medium">Edit Transactions received</h2>
        <ol aria-live="polite" className="text-muted-foreground">
          {log.length === 0 ? (
            <li>nothing saved yet</li>
          ) : (
            log.map((entry, index) => <li key={log.length - index}>{entry}</li>)
          )}
        </ol>
      </div>
      <p className="text-sm text-muted-foreground">
        Double-click a cell or press Enter to edit the whole row. Tab moves
        between the row&apos;s editors, Enter or Save row saves the row as one
        Edit Transaction, Escape or Cancel restores it. A row with an invalid
        cell, or a discount over 30% with fewer than 10 items, is not saved.
      </p>
    </div>
  )
}
