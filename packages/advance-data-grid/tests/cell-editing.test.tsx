import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  textCellEditor,
  type EditTransaction,
  type GridCellEditorProps,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  colour: string
  stock: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", colour: "Red", stock: 3 },
  { id: "p2", name: "Chair", colour: "Blue", stock: 12 },
  { id: "p3", name: "Desk", colour: "Oak", stock: 5 },
]

const editableColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", editable: true },
  { accessorKey: "colour", header: "Colour", editable: true },
  { accessorKey: "stock", header: "Stock", dataType: "number", editable: true },
]

function Products({
  columns = editableColumns,
  transactions,
}: {
  columns?: DataGridColumnDef<Product>[]
  transactions: EditTransaction[]
}) {
  const [data, setData] = useState(products)
  return (
    <>
      <DataGrid
        aria-label="Products"
        data={data}
        columns={columns}
        getRowId={(product) => product.id}
        onEditTransaction={(transaction) => {
          transactions.push(transaction)
          setData((rows) =>
            applyEditTransactionToRows(rows, transaction, (row) => row.id)
          )
        }}
        style={{ height: 300, width: 400 }}
      />
      <button type="button">After</button>
    </>
  )
}

async function renderProducts(columns?: DataGridColumnDef<Product>[]) {
  const transactions: EditTransaction[] = []
  const screen = await render(
    <Products columns={columns} transactions={transactions} />
  )
  return { screen, transactions }
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

const focusCell = async (row: number, column: number) => {
  await cell(row, column).click()
  await expect.element(cell(row, column)).toHaveFocus()
}

test("Enter edits the Focused Cell, Enter saves it as one Edit Transaction and moves to the next cell", async () => {
  const { transactions } = await renderProducts()
  await focusCell(1, 0)

  await userEvent.keyboard("{Enter}")
  const editor = page.getByRole("textbox", { name: "Edit Name" })
  await expect.element(editor).toHaveFocus()
  await expect.element(editor).toHaveValue("Lamp")

  await userEvent.keyboard(
    "{Backspace}{Backspace}{Backspace}{Backspace}Lantern{Enter}"
  )
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 1)).toHaveFocus()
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
  await expect.element(editor).not.toBeInTheDocument()
})

test("F2 and double-click start an edit; Escape cancels it and keeps the value", async () => {
  const { transactions } = await renderProducts()
  await focusCell(1, 1)

  await userEvent.keyboard("{F2}")
  const editor = page.getByRole("textbox", { name: "Edit Colour" })
  await expect.element(editor).toHaveValue("Red")
  await userEvent.keyboard("dish{Escape}")
  await expect.element(editor).not.toBeInTheDocument()
  await expect.element(cell(1, 1)).toHaveTextContent("Red")
  await expect.element(cell(1, 1)).toHaveFocus()

  await cell(2, 1).dblClick()
  await expect.element(editor).toHaveValue("Blue")
  await userEvent.keyboard("{Escape}")
  await expect.element(cell(2, 1)).toHaveFocus()
  expect(transactions).toEqual([])
})

test("typing a character replaces the value; Tab and Shift+Tab save and move along the row", async () => {
  const { transactions } = await renderProducts()
  await focusCell(1, 0)

  await userEvent.keyboard("B")
  const name = page.getByRole("textbox", { name: "Edit Name" })
  await expect.element(name).toHaveValue("B")
  await userEvent.keyboard("ulb{Tab}")
  await expect.element(cell(1, 0)).toHaveTextContent("Bulb")
  await expect.element(cell(1, 1)).toHaveFocus()

  await userEvent.keyboard("Green{Shift>}{Tab}{/Shift}")
  await expect.element(cell(1, 1)).toHaveTextContent("Green")
  await expect.element(cell(1, 0)).toHaveFocus()

  await focusCell(1, 1)
  await userEvent.keyboard("{Enter}{Shift>}{Enter}{/Shift}")
  await expect.element(cell(1, 0)).toHaveFocus()

  expect(transactions.map((t) => t.changes)).toEqual([
    [{ rowId: "p1", columnId: "name", oldValue: "Lamp", newValue: "Bulb" }],
    [{ rowId: "p1", columnId: "colour", oldValue: "Red", newValue: "Green" }],
  ])
})

test("the number Cell Editor sends numbers and won't save text that isn't one", async () => {
  const { transactions } = await renderProducts()
  await focusCell(1, 2)

  await userEvent.keyboard("{Enter}")
  const stock = page.getByRole("textbox", { name: "Edit Stock" })
  await expect.element(stock).toHaveValue("3")
  await userEvent.keyboard("{Backspace}1234.5x{Enter}")
  await expect.element(stock).toHaveAttribute("aria-invalid", "true")
  expect(transactions).toEqual([])

  await userEvent.keyboard("{Backspace}{Enter}")
  await expect.element(cell(1, 2)).toHaveTextContent("1,234.5")
  expect(transactions.map((t) => t.changes)).toEqual([
    [{ rowId: "p1", columnId: "stock", oldValue: 3, newValue: 1234.5 }],
  ])
})

test("the number Cell Editor reads and shows the Grid's locale", async () => {
  const transactions: EditTransaction[] = []
  function German() {
    const [data, setData] = useState(products)
    return (
      <DataGrid
        aria-label="Products"
        locale="de-DE"
        data={data}
        columns={editableColumns}
        getRowId={(product) => product.id}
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
  await render(<German />)
  await focusCell(1, 2)
  await userEvent.keyboard("1.234,5{Enter}")
  await expect.element(cell(1, 2)).toHaveTextContent("1.234,5")
  await focusCell(1, 2)
  await userEvent.keyboard("{F2}")
  await expect
    .element(page.getByRole("textbox", { name: "Edit Stock" }))
    .toHaveValue("1234,5")
  expect(transactions[0]?.changes[0]?.newValue).toBe(1234.5)
})

test("whether a cell is editable can depend on its row and column", async () => {
  await renderProducts([
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "colour",
      header: "Colour",
      editable: (cell) => cell.row.original.stock > 4,
    },
  ])
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}x")
  await expect.element(page.getByRole("textbox")).not.toBeInTheDocument()
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")

  await focusCell(1, 1)
  await userEvent.keyboard("{F2}")
  await cell(1, 1).dblClick()
  await expect.element(page.getByRole("textbox")).not.toBeInTheDocument()

  await focusCell(2, 1)
  await userEvent.keyboard("{F2}")
  await expect
    .element(page.getByRole("textbox", { name: "Edit Colour" }))
    .toHaveValue("Blue")
})

test("leaving the editor saves it; an unchanged value sends nothing", async () => {
  const { transactions } = await renderProducts()
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}{Enter}")
  expect(transactions).toEqual([])

  await focusCell(2, 0)
  await userEvent.keyboard("Sofa")
  await page.getByRole("button", { name: "After" }).click()
  await expect.element(cell(2, 0)).toHaveTextContent("Sofa")
  await expect.element(page.getByRole("textbox")).not.toBeInTheDocument()
  expect(transactions.map((t) => t.changes)).toEqual([
    [{ rowId: "p2", columnId: "name", oldValue: "Chair", newValue: "Sofa" }],
  ])
})

function ColourPicker({
  cell,
  value,
  startKey,
  label,
  save,
  cancel,
}: GridCellEditorProps<Product, string>) {
  return (
    <div role="group" aria-label={label}>
      <span>
        {cell.row.original.name}: {value} {startKey ? `(${startKey})` : ""}
      </span>
      {["Teal", "Plum"].map((colour) => (
        <button
          key={colour}
          type="button"
          onClick={() => save({ value: colour, move: "down" })}
        >
          {colour}
        </button>
      ))}
      <button type="button" onClick={cancel}>
        Keep
      </button>
    </div>
  )
}

test("a custom Cell Editor uses the same interface as the built-in ones", async () => {
  const { transactions } = await renderProducts([
    {
      accessorKey: "name",
      header: "Name",
      editable: true,
      cellEditor: textCellEditor,
    },
    {
      accessorKey: "colour",
      header: "Colour",
      editable: true,
      cellEditor: { component: ColourPicker },
    },
  ])
  await focusCell(1, 1)
  await userEvent.keyboard("q")
  const picker = page.getByRole("group", { name: "Edit Colour" })
  await expect.element(picker.getByText("Lamp: Red (q)")).toBeVisible()
  await picker.getByRole("button", { name: "Plum" }).click()
  await expect.element(cell(1, 1)).toHaveTextContent("Plum")
  await expect.element(cell(2, 1)).toHaveFocus()

  await userEvent.keyboard("{Enter}")
  await picker.getByRole("button", { name: "Keep" }).click()
  await expect.element(cell(2, 1)).toHaveTextContent("Blue")
  await expect.element(cell(2, 1)).toHaveFocus()

  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  await expect
    .element(page.getByRole("textbox", { name: "Edit Name" }))
    .toHaveValue("Lamp")
  expect(transactions.map((t) => t.changes)).toEqual([
    [{ rowId: "p1", columnId: "colour", oldValue: "Red", newValue: "Plum" }],
  ])
})

test("Ctrl/Cmd+F in an open Cell Editor is left to the browser and doesn't open Find", async () => {
  await renderProducts()
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const editor = page.getByRole("textbox", { name: "Edit Name" })
  await expect.element(editor).toHaveFocus()

  let prevented: boolean | undefined
  const listener = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === "f") prevented = event.defaultPrevented
  }
  window.addEventListener("keydown", listener)
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  window.removeEventListener("keydown", listener)

  expect(prevented).toBe(false)
  expect(page.getByRole("search").query()).toBeNull()
  await expect.element(editor).toHaveFocus()

  await userEvent.keyboard("{Escape}")
  await expect.element(cell(1, 0)).toHaveFocus()
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  await expect
    .element(page.getByRole("searchbox", { name: "Find in grid" }))
    .toHaveFocus()
})

test("enterDirection column: Enter goes down and Shift+Enter up", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={[{ name: "Lamp" }, { name: "Chair" }]}
      columns={[{ accessorKey: "name", header: "Name", editable: true }]}
      editOwnership="uncontrolled"
      enterDirection="column"
    />
  )
  await focusCell(1, 0)
  await userEvent.keyboard("Desk{Enter}")
  await expect.element(cell(2, 0)).toHaveFocus()
  await userEvent.keyboard("Stool{Shift>}{Enter}{/Shift}")
  await expect.element(cell(1, 0)).toHaveFocus()
})

test("Enter goes past cells that can't be edited, and from the row's end to the next row", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={[
        { name: "Lamp", colour: "Red", stock: 1 },
        { name: "Chair", colour: "Blue", stock: 2 },
      ]}
      columns={[
        { accessorKey: "name", header: "Name", editable: true },
        { accessorKey: "colour", header: "Colour" },
        {
          accessorKey: "stock",
          header: "Stock",
          dataType: "number",
          editable: true,
        },
      ]}
      enableRowSelection
      editOwnership="uncontrolled"
    />
  )
  await focusCell(1, 1)
  await userEvent.keyboard("Desk{Enter}")
  await expect.element(cell(1, 2)).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 3)).toHaveFocus()
  await userEvent.keyboard("5{Enter}")
  // past the tick box of the next row
  await expect.element(cell(2, 1)).toHaveFocus()
  await userEvent.keyboard("{Shift>}{Enter}{/Shift}")
  await expect.element(cell(1, 3)).toHaveFocus()
  await focusCell(2, 3)
  await userEvent.keyboard("{Enter}{Enter}")
  await expect.element(cell(2, 3)).toHaveFocus()
})
