"use client"

import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
  type PasteRejection,
} from "@prt-ts/advance-data-grid"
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
  {
    accessorKey: "discount",
    header: "Discount",
    dataType: "percent",
    size: 110,
    editable: true,
  },
  {
    accessorKey: "orderedOn",
    header: "Ordered on",
    dataType: "date",
    size: 130,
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

export function ClipboardExample() {
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [copyHeaders, setCopyHeaders] = useState(false)
  const [log, setLog] = useState<EditTransaction[]>([])
  const [rejected, setRejected] = useState<PasteRejection[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={copyHeaders}
          onChange={(event) => setCopyHeaders(event.target.checked)}
        />
        Copy with headers
      </label>
      <DataGrid
        aria-label="Sample orders"
        className="min-h-80 flex-1"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        copyHeaders={copyHeaders}
        onPasteRejected={setRejected}
        onEditTransaction={(transaction) => {
          if (transaction.source === "paste" || transaction.source === "cut") {
            setRejected([])
          }
          setLog((old) => [transaction, ...old].slice(0, 5))
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }}
      />
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <h2 className="font-medium">Edit Transactions received</h2>
          <ol aria-live="polite" className="text-muted-foreground">
            {log.length === 0 ? (
              <li>none yet</li>
            ) : (
              log.map((transaction, index) => (
                <li key={log.length - index}>
                  {transaction.source}: {transaction.changes.length} cells
                </li>
              ))
            )}
          </ol>
        </div>
        <div>
          <h2 className="font-medium">Cells that kept their value</h2>
          <ul aria-live="polite" className="text-muted-foreground">
            {rejected.length === 0 ? (
              <li>none</li>
            ) : (
              rejected.slice(0, 5).map((item) => (
                <li key={`${item.rowId}-${item.columnId}`}>
                  {item.rowId} {item.columnId}: “{item.text}” ({item.reason})
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Select cells and press Ctrl/Cmd+C, then paste into Excel or Google
        Sheets, or copy cells there and press Ctrl/Cmd+V here. One value fills
        the whole selection; a bigger block stops at the edge of the Grid. Cut
        (Ctrl/Cmd+X) clears the source when you paste, Escape cancels it, and
        Ctrl/Cmd+Z undoes a paste in one step. The Order column is read-only.
      </p>
    </div>
  )
}
