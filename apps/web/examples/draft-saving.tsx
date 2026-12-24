"use client"

import {
  applyEditTransactionToRows,
  type CommitMode,
  type DataGridColumnDef,
  type EditOwnership,
  type EditTransaction,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

import {
  Block,
  Controls,
  DataGrid,
  Field,
  Heading,
  Note,
  Page,
  PlainList,
  Select,
} from "@/examples/ui"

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
    <Page>
      <Controls>
        <Field>
          Ownership
          <Select
            value={ownership}
            onChange={(event) =>
              setOwnership(event.target.value as EditOwnership)
            }
          >
            <option value="uncontrolled">
              Uncontrolled (Grid keeps a Draft)
            </option>
            <option value="controlled">Controlled (host owns the rows)</option>
          </Select>
        </Field>
        <Field>
          Commit Mode
          <Select
            value={commitMode}
            onChange={(event) =>
              setCommitMode(event.target.value as CommitMode)
            }
          >
            <option value="batch">Batch (Save and Discard)</option>
            <option value="immediate">Immediate (after each edit)</option>
          </Select>
        </Field>
      </Controls>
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
      />
      <Block>
        <Heading>Received by the host</Heading>
        <PlainList aria-live="polite">
          {log.length === 0 ? (
            <li>nothing saved yet</li>
          ) : (
            log.map((entry, index) => <li key={log.length - index}>{entry}</li>)
          )}
        </PlainList>
      </Block>
      <Note>
        Edit Product, Quantity or Price. In batch Commit Mode edited cells are
        marked until you choose Save or Discard; in immediate Commit Mode each
        edit is saved straight away.
      </Note>
    </Page>
  )
}
