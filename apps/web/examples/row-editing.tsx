"use client"

import {
  type DataGridColumnDef,
  type DataGridInstance,
  type EditTransaction,
  type RowValidator,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useRef, useState } from "react"

import {
  Block,
  Button,
  Controls,
  DataGrid,
  Heading,
  InlineField,
  Note,
  Page,
  PlainList,
  Select,
} from "@/examples/ui"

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
  const [ownButtons, setOwnButtons] = useState(false)
  const grid = useRef<DataGridInstance<SampleRow, unknown>>(null)

  return (
    <Page>
      {/* a press here keeps the row open, so Cancel can cancel it */}
      <Controls data-keep-row-editing>
        <InlineField>
          Save and Cancel
          <Select
            value={ownButtons ? "own" : "grid"}
            onChange={(event) => setOwnButtons(event.target.value === "own")}
          >
            <option value="grid">The Grid&apos;s buttons</option>
            <option value="own">Our own buttons</option>
          </Select>
        </InlineField>
        {ownButtons && (
          <>
            <Button onClick={() => grid.current?.saveRowEdit()}>
              Save order
            </Button>
            <Button onClick={() => grid.current?.cancelRowEdit()}>
              Cancel order
            </Button>
          </>
        )}
      </Controls>
      <DataGrid
        gridRef={grid}
        editActions={!ownButtons}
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
      />
      <Block>
        <Heading>Edit Transactions received</Heading>
        <PlainList aria-live="polite">
          {log.length === 0 ? (
            <li>nothing saved yet</li>
          ) : (
            log.map((entry, index) => <li key={log.length - index}>{entry}</li>)
          )}
        </PlainList>
      </Block>
      <Note>
        Double-click a cell or press Enter to edit the whole row. Enter and Tab
        move between the row&apos;s editors. Enter on the last one saves the row
        as one Edit Transaction and edits the next row. A click outside the row,
        Ctrl+Enter or Save row also saves it, and Escape or Cancel restores it.
        A row with an invalid cell, or a discount over 30% with fewer than 10
        items, is not saved.
      </Note>
    </Page>
  )
}
