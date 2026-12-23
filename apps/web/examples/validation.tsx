"use client"

import {
  DataGrid,
  type CommitMode,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener("abort", () => clearTimeout(timer))
  })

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
    // a pretend stock lookup on a server
    validate: async (value, { signal }) => {
      await wait(1_200, signal)
      return Number(value) > 50 ? "Only 50 left in stock" : null
    },
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 130,
    editable: true,
    validate: (value) => (Number(value) <= 0 ? "Must be more than 0" : null),
  },
  { accessorKey: "status", header: "Status", dataType: "select", size: 120 },
]

const controlClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"

const describe = (transaction: EditTransaction) =>
  transaction.changes
    .map(
      (change) =>
        `${change.rowId} ${change.columnId}: ${String(change.oldValue)} → ${String(change.newValue)}`
    )
    .join(", ")

export function ValidationExample() {
  const [commitMode, setCommitMode] = useState<CommitMode>("batch")
  const [rows] = useState(() => makeSampleRows(1_000))
  const [log, setLog] = useState<string[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <label className="flex flex-col gap-1 self-start text-sm">
        Commit Mode
        <select
          className={controlClass}
          value={commitMode}
          onChange={(event) => setCommitMode(event.target.value as CommitMode)}
        >
          <option value="batch">Batch (Save and Discard)</option>
          <option value="immediate">Immediate (after each edit)</option>
        </select>
      </label>
      <DataGrid
        key={commitMode}
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        editOwnership="uncontrolled"
        commitMode={commitMode}
        onEditTransaction={(transaction) =>
          setLog((old) =>
            [`saved: ${describe(transaction)}`, ...old].slice(0, 5)
          )
        }
        className="min-h-80 flex-1"
      />
      <div className="text-sm">
        <h2 className="font-medium">Received by the host</h2>
        <ol aria-live="polite" className="text-muted-foreground">
          {log.length === 0 ? (
            <li>nothing saved yet</li>
          ) : (
            log.map((entry, index) => <li key={log.length - index}>{entry}</li>)
          )}
        </ol>
      </div>
      <p className="text-sm text-muted-foreground">
        Product needs 3 letters and Price must be above 0 (instant checks).
        Quantity is checked against stock on a pretend server: the cell shows a
        spinner meanwhile, and a newer edit replaces the older check. Invalid
        cells stay in the Draft and are not saved.
      </p>
    </div>
  )
}
