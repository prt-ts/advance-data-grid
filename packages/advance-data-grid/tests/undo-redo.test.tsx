import {
  applyEditTransactionToRows,
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  stock: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", stock: 3 },
  { id: "p2", name: "Chair", stock: 12 },
  { id: "p3", name: "Desk", stock: 5 },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", editable: true },
  { accessorKey: "stock", header: "Stock", dataType: "number", editable: true },
]

function Products({
  transactions,
  editHistoryDepth,
  undoRedo,
}: {
  transactions: EditTransaction[]
  editHistoryDepth?: number
  undoRedo?: boolean
}) {
  const [data, setData] = useState(products)
  return (
    <DataGrid
      aria-label="Products"
      data={data}
      columns={columns}
      getRowId={(product) => product.id}
      editHistoryDepth={editHistoryDepth}
      undoRedo={undoRedo}
      onEditTransaction={(transaction) => {
        transactions.push(transaction)
        setData((rows) =>
          applyEditTransactionToRows(rows, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 400 }}
    />
  )
}

async function renderProducts(editHistoryDepth?: number) {
  const transactions: EditTransaction[] = []
  await render(
    <Products transactions={transactions} editHistoryDepth={editHistoryDepth} />
  )
  return transactions
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

async function editName(row: number, text: string) {
  await cell(row, 0).click()
  await expect.element(cell(row, 0)).toHaveFocus()
  await userEvent.keyboard(`${text}{Enter}`)
  await expect.element(cell(row, 0)).toHaveTextContent(text)
}

const undoKeys = "{Control>}z{/Control}"
const redoKeys = "{Control>}{Shift>}z{/Shift}{/Control}"

test("Ctrl+Z undoes the last Edit Transaction and Ctrl+Shift+Z or Ctrl+Y redoes it", async () => {
  const transactions = await renderProducts()
  await editName(1, "Lantern")

  await userEvent.keyboard(undoKeys)
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")
  await expect.element(cell(1, 0)).toHaveFocus()

  await userEvent.keyboard(redoKeys)
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")

  await userEvent.keyboard(undoKeys)
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")
  await userEvent.keyboard("{Control>}y{/Control}")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")

  const change = (oldValue: string, newValue: string) => [
    { rowId: "p1", columnId: "name", oldValue, newValue },
  ]
  expect(transactions).toEqual([
    { source: "edit", changes: change("Lamp", "Lantern") },
    { source: "undo", changes: change("Lantern", "Lamp") },
    { source: "redo", changes: change("Lamp", "Lantern") },
    { source: "undo", changes: change("Lantern", "Lamp") },
    { source: "redo", changes: change("Lamp", "Lantern") },
  ])
})

function ProductsFromCode({
  transactions,
}: {
  transactions: EditTransaction[]
}) {
  const [data, setData] = useState(products)
  const grid = useDataGrid({
    data,
    columns,
    getRowId: (product) => product.id,
    onEditTransaction: (transaction) => {
      transactions.push(transaction)
      setData((rows) =>
        applyEditTransactionToRows(rows, transaction, (row) => row.id)
      )
    },
  })
  return (
    <>
      <button
        type="button"
        onClick={() =>
          grid.applyEditTransaction({
            source: "paste",
            changes: [
              {
                rowId: "p2",
                columnId: "name",
                oldValue: "Chair",
                newValue: "Sofa",
              },
              { rowId: "p3", columnId: "stock", oldValue: 5, newValue: 50 },
            ],
          })
        }
      >
        Paste
      </button>
      <button
        type="button"
        disabled={!grid.getCanUndo()}
        onClick={() => grid.undo()}
      >
        Undo
      </button>
      <button
        type="button"
        disabled={!grid.getCanRedo()}
        onClick={() => grid.redo()}
      >
        Redo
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

test("undo and redo move a whole Edit Transaction and can be called from code", async () => {
  const transactions: EditTransaction[] = []
  await render(<ProductsFromCode transactions={transactions} />)
  const undo = page.getByRole("button", { name: "Undo" })
  const redo = page.getByRole("button", { name: "Redo" })
  await expect.element(undo).toBeDisabled()
  await expect.element(redo).toBeDisabled()

  await page.getByRole("button", { name: "Paste" }).click()
  await expect.element(cell(2, 0)).toHaveTextContent("Sofa")
  await expect.element(cell(3, 1)).toHaveTextContent("50")
  await expect.element(redo).toBeDisabled()

  await undo.click()
  await expect.element(cell(2, 0)).toHaveTextContent("Chair")
  await expect.element(cell(3, 1)).toHaveTextContent("5")
  await expect.element(undo).toBeDisabled()

  await redo.click()
  await expect.element(cell(2, 0)).toHaveTextContent("Sofa")
  await expect.element(cell(3, 1)).toHaveTextContent("50")
  await expect.element(redo).toBeDisabled()
  await expect.element(undo).toBeEnabled()

  expect(transactions.map((t) => t.source)).toEqual(["paste", "undo", "redo"])
  expect(transactions[1]?.changes).toEqual([
    { rowId: "p2", columnId: "name", oldValue: "Sofa", newValue: "Chair" },
    { rowId: "p3", columnId: "stock", oldValue: 50, newValue: 5 },
  ])
})

test("history depth limits how far undo goes, and a new edit clears the redo history", async () => {
  const transactions = await renderProducts(2)
  await editName(1, "A")
  await editName(1, "B")
  await editName(1, "C")

  for (let i = 0; i < 3; i++) await userEvent.keyboard(undoKeys)
  await expect.element(cell(1, 0)).toHaveTextContent("A")
  expect(transactions.filter((t) => t.source === "undo")).toHaveLength(2)

  await editName(2, "Stool")
  await userEvent.keyboard(redoKeys)
  await userEvent.keyboard("{Control>}y{/Control}")
  await expect.element(cell(1, 0)).toHaveTextContent("A")
  expect(transactions.filter((t) => t.source === "redo")).toHaveLength(0)
})

test("a depth of 0 turns undo off", async () => {
  const transactions = await renderProducts(0)
  await editName(1, "Lantern")
  await userEvent.keyboard(undoKeys)
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  expect(transactions.map((t) => t.source)).toEqual(["edit"])
})

test("Cmd+Z in an open Cell Editor is left to the input; on the cell it undoes", async () => {
  const transactions = await renderProducts()
  await editName(1, "Lantern")
  await cell(1, 0).click()

  await userEvent.keyboard("{F2}")
  const editor = page.getByRole("textbox", { name: "Edit Name" })
  await expect.element(editor).toHaveFocus()
  await userEvent.keyboard("{Meta>}z{/Meta}{Escape}")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  expect(transactions.map((t) => t.source)).toEqual(["edit"])

  await userEvent.keyboard("{Meta>}z{/Meta}")
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")
  expect(transactions.map((t) => t.source)).toEqual(["edit", "undo"])
})

test("the undoRedo buttons step through edits and are disabled when there is nothing to step", async () => {
  const screen = await render(<Products transactions={[]} undoRedo />)
  const grid = screen.getByRole("grid", { name: "Products" })
  const undo = screen.getByRole("button", { name: "Undo" })
  const redo = screen.getByRole("button", { name: "Redo" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  await expect.element(undo).toBeDisabled()
  await expect.element(redo).toBeDisabled()

  await cell("Lamp").dblClick()
  await userEvent.fill(grid.getByRole("textbox"), "Torch")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell("Torch")).toBeVisible()
  await undo.click()
  await expect.element(cell("Lamp")).toBeVisible()
  await expect.element(undo).toBeDisabled()
  await redo.click()
  await expect.element(cell("Torch")).toBeVisible()
  await expect.element(redo).toBeDisabled()
})
