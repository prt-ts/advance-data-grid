"use client"

import {
  applyEditTransactionToRows,
  type DataGridColumnDef,
  type EditTransaction,
  type GridCellEditor,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

import {
  Block,
  Button,
  CellInput,
  Controls,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  Heading,
  Note,
  Page,
  PlainList,
  useDataGrid,
} from "@/examples/ui"

const toInputDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

const dateEditor: GridCellEditor<SampleRow> = {
  component: ({ value, label, onValueChange }) => (
    <CellInput
      type="date"
      aria-label={label}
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
    <Page>
      <Controls>
        <Button disabled={!grid.getCanUndo()} onClick={() => grid.undo()}>
          Undo
        </Button>
        <Button disabled={!grid.getCanRedo()} onClick={() => grid.redo()}>
          Redo
        </Button>
      </Controls>
      <DataGridRoot grid={grid} aria-label="Sample orders">
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <Block>
        <Heading>Edit Transactions received</Heading>
        <PlainList aria-live="polite">
          {log.length === 0 ? (
            <li>none yet</li>
          ) : (
            log.map((transaction, index) => (
              <li key={log.length - index}>
                {transaction.source}: {describe(transaction)}
              </li>
            ))
          )}
        </PlainList>
      </Block>
      <Note>
        Select cells, then drag the square on the range&apos;s corner up, down,
        left or right. Two numbers or dates with a steady step continue the
        series (1, 2 → 3, 4; Jan 15, Feb 15 → Mar 15); anything else is copied.
        Shipped orders are locked and skipped. Each fill is one Edit
        Transaction, so Ctrl/Cmd+Z undoes it in one step; Escape cancels a drag.
      </Note>
    </Page>
  )
}
