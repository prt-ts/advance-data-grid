import {
  applyEditTransactionToRows,
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  useDataGrid,
  type CellChange,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Product {
  id: string
  name: string
  stock: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", stock: 3 },
  { id: "p2", name: "Chair", stock: 12 },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", editable: true },
  { accessorKey: "stock", header: "Stock", dataType: "number", editable: true },
]

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

// a printable key starts an edit that replaces the value
async function typeInto(row: number, column: number, text: string) {
  await cell(row, column).click()
  await userEvent.keyboard(`${text}{Enter}`)
}

test("uncontrolled batch editing keeps a Draft with Dirty Cells until Save", async () => {
  const transactions: EditTransaction[] = []
  const saves: CellChange[][] = []
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      editOwnership="uncontrolled"
      commitMode="batch"
      onEditTransaction={(transaction) => transactions.push(transaction)}
      onSaveDraft={(changes) => saves.push(changes)}
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(1, 0, "Lantern")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 0)).toHaveAccessibleDescription("Unsaved change")
  await expect.element(cell(1, 0)).toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-dirty")
  expect(transactions).toEqual([])
  await expect
    .element(page.getByText("1 unsaved change", { exact: true }))
    .toBeVisible()

  await page.getByRole("button", { name: "Save" }).click()
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect
    .element(page.getByRole("button", { name: "Save" }))
    .toBeDisabled()
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        {
          rowId: "p1",
          columnId: "name",
          oldValue: "Lamp",
          newValue: "Lantern",
        },
      ],
    },
  ])
  expect(saves).toEqual([
    [{ rowId: "p1", columnId: "name", oldValue: "Lamp", newValue: "Lantern" }],
  ])
})

test("Discard drops the Draft and the consumer receives nothing", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      editOwnership="uncontrolled"
      commitMode="batch"
      onEditTransaction={(transaction) => transactions.push(transaction)}
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(1, 0, "Lantern")
  await typeInto(2, 1, "20")
  await expect
    .element(page.getByText("2 unsaved changes", { exact: true }))
    .toBeVisible()
  await expect.element(cell(2, 1)).toHaveTextContent("20")

  await page.getByRole("button", { name: "Discard" }).click()
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")
  await expect.element(cell(2, 1)).toHaveTextContent("12")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect
    .element(page.getByText("0 unsaved changes", { exact: true }))
    .toBeVisible()
  expect(transactions).toEqual([])
})

test("a cell edited back to its saved value is no longer dirty", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(1, 0, "Lantern")
  await expect.element(cell(1, 0)).toHaveAttribute("data-dirty")
  await typeInto(1, 0, "Lamp")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).not.toHaveAccessibleDescription()
  await expect
    .element(page.getByRole("button", { name: "Save" }))
    .toBeDisabled()
})

test("uncontrolled immediate editing saves each Edit Transaction in the Grid", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      editOwnership="uncontrolled"
      onEditTransaction={(transaction) => transactions.push(transaction)}
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(1, 1, "4")
  await expect.element(cell(1, 1)).toHaveTextContent("4")
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-dirty")
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [{ rowId: "p1", columnId: "stock", oldValue: 3, newValue: 4 }],
    },
  ])
  expect(page.getByRole("button", { name: "Save" }).query()).toBeNull()

  await typeInto(1, 1, "5")
  await expect.element(cell(1, 1)).toHaveTextContent("5")
  expect(transactions[1]?.changes).toEqual([
    { rowId: "p1", columnId: "stock", oldValue: 4, newValue: 5 },
  ])
})

function ControlledProducts({ onRows }: { onRows: (rows: Product[]) => void }) {
  const [rows, setRows] = useState(products)
  return (
    <DataGrid
      aria-label="Products"
      data={rows}
      columns={columns}
      getRowId={(product) => product.id}
      commitMode="batch"
      onEditTransaction={(transaction) =>
        setRows((current) => {
          const next = applyEditTransactionToRows(
            current,
            transaction,
            (row) => row.id
          )
          onRows(next)
          return next
        })
      }
      style={{ height: 300, width: 400 }}
    />
  )
}

test("controlled batch editing hands the collected Edit Transactions to the host on Save", async () => {
  const hostRows: Product[][] = []
  await render(<ControlledProducts onRows={(rows) => hostRows.push(rows)} />)

  await typeInto(1, 0, "Lantern")
  await typeInto(1, 0, "Lamp shade")
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp shade")
  await expect.element(cell(1, 0)).toHaveAttribute("data-dirty")
  expect(hostRows).toEqual([])

  await page.getByRole("button", { name: "Save" }).click()
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp shade")
  expect(hostRows.at(-1)?.[0]).toEqual({
    id: "p1",
    name: "Lamp shade",
    stock: 3,
  })
})

function DraftFromCode({
  onSave,
}: {
  onSave: (changes: CellChange[]) => void
}) {
  const [rows, setRows] = useState(products)
  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (product) => product.id,
    editOwnership: "uncontrolled",
    commitMode: "batch",
    onSaveDraft: onSave,
  })
  return (
    <>
      <output aria-label="Draft">
        {grid
          .getDraftChanges()
          .map(
            (change) =>
              `${change.rowId}.${change.columnId}=${String(change.newValue)}`
          )
          .join(", ")}
      </output>
      <button type="button" onClick={() => grid.saveDraft()}>
        Save from code
      </button>
      <button type="button" onClick={() => grid.discardDraft()}>
        Discard from code
      </button>
      <button
        type="button"
        onClick={() => setRows([{ id: "p1", name: "Desk", stock: 1 }])}
      >
        Load new rows
      </button>
      <DataGridRoot
        grid={grid}
        aria-label="Products"
        style={{ height: 300, width: 400 }}
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    </>
  )
}

test("code reads the Draft's changes, saves them and discards them", async () => {
  const saves: CellChange[][] = []
  await render(<DraftFromCode onSave={(changes) => saves.push(changes)} />)
  const draft = page.getByRole("status", { name: "Draft" })

  await typeInto(1, 0, "Lantern")
  await expect.element(draft).toHaveTextContent("p1.name=Lantern")
  await page.getByRole("button", { name: "Save from code" }).click()
  await expect.element(draft).toBeEmptyDOMElement()
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  expect(saves).toEqual([
    [{ rowId: "p1", columnId: "name", oldValue: "Lamp", newValue: "Lantern" }],
  ])

  await typeInto(2, 1, "7")
  await expect.element(draft).toHaveTextContent("p2.stock=7")
  await page.getByRole("button", { name: "Discard from code" }).click()
  await expect.element(draft).toBeEmptyDOMElement()
  await expect.element(cell(2, 1)).toHaveTextContent("12")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")

  // new rows from the host are the new saved values
  await page.getByRole("button", { name: "Load new rows" }).click()
  await expect.element(cell(1, 0)).toHaveTextContent("Desk")
})

interface Person {
  id: string
  name: { first: string }
  city: string
}

const people: Person[] = [
  { id: "a", name: { first: "Ada" }, city: "london" },
  { id: "b", name: { first: "Bo" }, city: "paris" },
]

const personColumns: DataGridColumnDef<Person>[] = [
  { accessorKey: "name.first", header: "First name", editable: true },
  {
    id: "city",
    accessorFn: (person) => person.city.toUpperCase(),
    header: "City",
    editable: true,
  },
]

test("Draft values show in nested accessorKey and accessorFn columns", async () => {
  await render(
    <DataGrid
      aria-label="People"
      data={people}
      columns={personColumns}
      getRowId={(person) => person.id}
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(1, 0, "Grace")
  await typeInto(1, 1, "ROME")
  await expect.element(cell(1, 0)).toHaveTextContent("Grace")
  await expect.element(cell(1, 0)).toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).toHaveTextContent("ROME")
  await expect.element(cell(1, 1)).toHaveAttribute("data-dirty")
})

test("saved edits show in nested accessorKey and accessorFn columns", async () => {
  await render(
    <DataGrid
      aria-label="People"
      data={people}
      columns={personColumns}
      getRowId={(person) => person.id}
      editOwnership="uncontrolled"
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(2, 0, "Bea")
  await typeInto(2, 1, "OSLO")
  await expect.element(cell(2, 0)).toHaveTextContent("Bea")
  await expect.element(cell(2, 1)).toHaveTextContent("OSLO")
})

function RebuildingProducts() {
  const [source, setSource] = useState(products)
  return (
    <>
      <button
        onClick={() => setSource((rows) => rows.map((row) => ({ ...row })))}
      >
        Refetch
      </button>
      <button
        onClick={() =>
          setSource((rows) =>
            rows.map((row) => (row.id === "p1" ? { ...row, stock: 9 } : row))
          )
        }
      >
        Restock
      </button>
      <DataGrid
        aria-label="Products"
        data={source.map((row) => row)}
        columns={columns}
        getRowId={(product) => product.id}
        editOwnership="uncontrolled"
        style={{ height: 300, width: 400 }}
      />
    </>
  )
}

test("uncontrolled saved edits survive a new `data` array until the host changes that cell", async () => {
  await render(<RebuildingProducts />)

  await typeInto(1, 1, "4")
  await typeInto(2, 0, "Stool")
  await page.getByRole("button", { name: "Refetch" }).click()
  await expect.element(cell(1, 1)).toHaveTextContent("4")
  await expect.element(cell(2, 0)).toHaveTextContent("Stool")

  await page.getByRole("button", { name: "Restock" }).click()
  await expect.element(cell(1, 1)).toHaveTextContent("9")
  await expect.element(cell(2, 0)).toHaveTextContent("Stool")
})

test("saving or discarding the Draft clears the undo history", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      editOwnership="uncontrolled"
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )

  await typeInto(1, 0, "Lantern")
  await page.getByRole("button", { name: "Save" }).click()
  await cell(1, 0).click()
  await userEvent.keyboard("{Control>}z{/Control}")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")

  await typeInto(2, 0, "Stool")
  await page.getByRole("button", { name: "Discard" }).click()
  await expect.element(cell(2, 0)).toHaveTextContent("Chair")
  await cell(2, 0).click()
  await userEvent.keyboard("{Control>}z{/Control}")
  await expect.element(cell(2, 0)).toHaveTextContent("Chair")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
})
