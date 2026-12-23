"use client"

import {
  applyEditTransactionToRows,
  DataGrid,
  type CommitMode,
  type DataGridColumnDef,
  type EditOwnership,
  type EditTransaction,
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
    size: 120,
    editable: true,
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 130,
    editable: true,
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

export function DraftSavingExample() {
  const [ownership, setOwnership] = useState<EditOwnership>("uncontrolled")
  const [commitMode, setCommitMode] = useState<CommitMode>("batch")
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [log, setLog] = useState<string[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          Ownership
          <select
            className={controlClass}
            value={ownership}
            onChange={(event) =>
              setOwnership(event.target.value as EditOwnership)
            }
          >
            <option value="uncontrolled">
              Uncontrolled (Grid keeps a Draft)
            </option>
            <option value="controlled">Controlled (host owns the rows)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Commit Mode
          <select
            className={controlClass}
            value={commitMode}
            onChange={(event) =>
              setCommitMode(event.target.value as CommitMode)
            }
          >
            <option value="batch">Batch (Save and Discard)</option>
            <option value="immediate">Immediate (after each edit)</option>
          </select>
        </label>
      </div>
      <DataGrid
        // a new choice starts a fresh Grid
        key={`${ownership}-${commitMode}`}
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        editOwnership={ownership}
        commitMode={commitMode}
        onEditTransaction={(transaction) => {
          setLog((old) =>
            [
              `saved ${transaction.source}: ${describe(transaction)}`,
              ...old,
            ].slice(0, 5)
          )
          if (ownership === "controlled") {
            setRows((old) =>
              applyEditTransactionToRows(old, transaction, (row) => row.id)
            )
          }
        }}
        onSaveDraft={(changes) =>
          setLog((old) =>
            [`Draft saved: ${changes.length} changes`, ...old].slice(0, 5)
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
        Edit Product, Quantity or Price. In batch Commit Mode edited cells are
        marked until you choose Save or Discard; in immediate Commit Mode each
        edit is saved straight away.
      </p>
    </div>
  )
}
