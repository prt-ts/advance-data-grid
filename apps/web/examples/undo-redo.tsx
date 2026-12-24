"use client"

import {
  applyEditTransactionToRows,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useState } from "react"

import {
  Block,
  Button,
  Controls,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  Heading,
  InlineField,
  Muted,
  Note,
  Page,
  PlainList,
  Select,
  useDataGrid,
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

const depths = [3, 10, 100]

const describe = (transaction: EditTransaction) =>
  transaction.changes
    .map(
      (change) =>
        `${change.rowId} ${change.columnId}: ${String(change.oldValue)} → ${String(change.newValue)}`
    )
    .join(", ")

export function UndoRedoExample() {
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [depth, setDepth] = useState(10)
  const [log, setLog] = useState<EditTransaction[]>([])

  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    editHistoryDepth: depth,
    onEditTransaction: (transaction) => {
      setLog((old) => [transaction, ...old].slice(0, 6))
      setRows((old) =>
        applyEditTransactionToRows(old, transaction, (row) => row.id)
      )
    },
  })

  const raisePrices = () =>
    grid.applyEditTransaction({
      source: "edit",
      changes: rows.slice(0, 5).map((row) => ({
        rowId: row.id,
        columnId: "price",
        oldValue: row.price,
        newValue: Math.round(row.price * 110) / 100,
      })),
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
        <Button onClick={raisePrices}>Raise the first 5 prices by 10%</Button>
        <InlineField>
          History depth
          <Select
            value={depth}
            onChange={(event) => setDepth(Number(event.target.value))}
          >
            {depths.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </InlineField>
        <Muted>
          {grid.atoms.editHistory.get().undo.length} to undo,{" "}
          {grid.atoms.editHistory.get().redo.length} to redo
        </Muted>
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
        Edit Product, Quantity or Price, then press Ctrl/Cmd+Z to undo and
        Ctrl/Cmd+Shift+Z or Ctrl+Y to redo. The price raise is one Edit
        Transaction, so one undo reverts all five cells. A new edit clears what
        could be redone.
      </Note>
    </Page>
  )
}
