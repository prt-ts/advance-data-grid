"use client"

import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { createGridFormulas } from "@prt-ts/advance-data-grid/formulas"
import { useState } from "react"

interface Line {
  id: string
  item: string
  price: number | string | null
  quantity: number | null
  total: number | string | null
}

const ref = (column: string, row: string) =>
  `REF(COLUMN("${column}"),ROW("${row}"))`

const items: [string, number, number][] = [
  ["Notebooks", 4.5, 20],
  ["Pens (box)", 7.25, 6],
  ["Printer paper", 32, 3],
  ["Stapler", 12.9, 2],
  ["Desk lamp", 28, 1],
  ["Whiteboard markers", 9.5, 4],
]

const lineIds = items.map((_, index) => `line-${index + 1}`)

const initialLines: Line[] = [
  ...items.map(([item, price, quantity], index) => {
    const id = lineIds[index]!
    return {
      id,
      item,
      price,
      quantity,
      total: `=${ref("price", id)}*${ref("quantity", id)}`,
    }
  }),
  {
    id: "subtotal",
    item: "Subtotal",
    price: null,
    quantity: null,
    total: `=SUM(REF(COLUMN("total"),ROWS(${lineIds.map((id) => `"${id}"`).join(",")})))`,
  },
  {
    id: "tax",
    item: "Tax (8%)",
    price: null,
    quantity: null,
    total: `=ROUND(${ref("total", "subtotal")}*8%,2)`,
  },
  {
    id: "grand-total",
    item: "Total",
    price: null,
    quantity: null,
    total: `=${ref("total", "subtotal")}+${ref("total", "tax")}`,
  },
]

const formulas = createGridFormulas({
  functions: {
    // a custom function: =DISCOUNT(D1, 10) takes 10% off
    DISCOUNT: (value, percent) => Number(value) * (1 - Number(percent) / 100),
  },
})

const columns: DataGridColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item (A)", size: 190, editable: true },
  {
    accessorKey: "price",
    header: "Price (B)",
    dataType: "currency",
    size: 130,
    editable: true,
    enableFormulas: true,
  },
  {
    accessorKey: "quantity",
    header: "Qty (C)",
    dataType: "number",
    size: 110,
    editable: true,
  },
  {
    accessorKey: "total",
    header: "Total (D)",
    dataType: "currency",
    size: 140,
    editable: true,
    enableFormulas: true,
  },
]

export function FormulasExample() {
  const [rows, setRows] = useState(initialLines)
  const [log, setLog] = useState<EditTransaction[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DataGrid
        aria-label="Order lines with formulas"
        data={rows}
        columns={columns}
        formulas={formulas}
        getRowId={(row) => row.id}
        onEditTransaction={(transaction) => {
          setLog((old) => [transaction, ...old].slice(0, 3))
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }}
        className="min-h-80 flex-1"
      />
      <div className="text-sm">
        <h2 className="font-medium">Stored values received</h2>
        <ol aria-live="polite" className="break-all text-muted-foreground">
          {log.length === 0 ? (
            <li>none yet</li>
          ) : (
            log.map((transaction, index) => (
              <li key={log.length - index}>
                {transaction.changes
                  .map(
                    (change) =>
                      `${change.rowId} ${change.columnId}: ${String(change.newValue)}`
                  )
                  .join(", ")}
              </li>
            ))
          )}
        </ol>
      </div>
      <p className="text-sm text-muted-foreground">
        Price and Total accept formulas such as =B1*C1, =SUM(D1:D6) or
        =DISCOUNT(D1,10). References use the letters in the headers and the row
        numbers on screen; the Grid stores them by row id, so sorting or
        filtering keeps every result. Change a price or quantity and the totals
        recalculate. Try =1/0 to see an error.
      </p>
    </div>
  )
}
