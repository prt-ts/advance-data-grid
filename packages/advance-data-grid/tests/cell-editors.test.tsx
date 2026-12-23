import "./host-theme.css"

import {
  applyEditTransactionToRows,
  createRatingCellEditor,
  DataGrid,
  type DataGridColumnDef,
  type DataGridProps,
  type EditTransaction,
  type GridCellEditor,
  type GridCellEditorProps,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  price: number
  discount: number
  inStock: boolean
  featured: boolean
  rating: number | null
  colour: string
}

const products: Product[] = [
  {
    id: "p1",
    name: "Lamp",
    price: 1234.5,
    discount: 0.25,
    inStock: true,
    featured: false,
    rating: 3,
    colour: "#ff0000",
  },
  {
    id: "p2",
    name: "Chair",
    price: 80,
    discount: 0.1,
    inStock: false,
    featured: true,
    rating: null,
    colour: "#0000ff",
  },
]

type GridProps = Omit<
  DataGridProps<Product>,
  "data" | "columns" | "getRowId" | "onEditTransaction"
>

async function renderProducts(
  columns: DataGridColumnDef<Product>[],
  props: GridProps = {}
) {
  const transactions: EditTransaction[] = []
  function Products() {
    const [data, setData] = useState(products)
    return (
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
        {...props}
      />
    )
  }
  await render(<Products />)
  return { transactions, changes: () => transactions.map((t) => t.changes) }
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

const focusCell = async (row: number, column: number) => {
  await cell(row, column).click()
  await expect.element(cell(row, column)).toHaveFocus()
}

function ShoutingEditor({
  value,
  label,
  save,
}: GridCellEditorProps<Product, string>) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => save({ value: String(value).toUpperCase() })}
    >
      Shout
    </button>
  )
}
const shoutingEditor: GridCellEditor<Product, string> = {
  component: ShoutingEditor,
}

test("a Cell Editor registered by name replaces the built-in one and can be named by columns", async () => {
  const { changes } = await renderProducts(
    [
      { accessorKey: "name", header: "Name", editable: true },
      {
        accessorKey: "colour",
        header: "Colour",
        editable: true,
        cellEditor: "shout",
      },
    ],
    { cellEditors: { text: shoutingEditor, shout: shoutingEditor } }
  )
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  await page.getByRole("button", { name: "Edit Name" }).click()
  await expect.element(cell(1, 0)).toHaveTextContent("LAMP")

  await cell(2, 1).dblClick()
  await page.getByRole("button", { name: "Edit Colour" }).click()
  await expect.element(cell(2, 1)).toHaveTextContent("#0000FF")
  expect(changes()).toEqual([
    [{ rowId: "p1", columnId: "name", oldValue: "Lamp", newValue: "LAMP" }],
    [
      {
        rowId: "p2",
        columnId: "colour",
        oldValue: "#0000ff",
        newValue: "#0000FF",
      },
    ],
  ])
})

const priceColumn: DataGridColumnDef<Product> = {
  accessorKey: "price",
  header: "Price",
  dataType: "currency",
  editable: true,
}

test("the currency Cell Editor shows the amount without grouping and reads typed amounts", async () => {
  const { changes } = await renderProducts([priceColumn])
  await focusCell(1, 0)
  await userEvent.keyboard("{F2}")
  const editor = page.getByRole("textbox", { name: "Edit Price" })
  await expect.element(editor).toHaveValue("1234.50")
  await expect.element(page.getByText("$", { exact: true })).toBeVisible()

  await editor.fill("$2,000.5")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 0)).toHaveTextContent("$2,000.50")
  expect(changes()).toEqual([
    [{ rowId: "p1", columnId: "price", oldValue: 1234.5, newValue: 2000.5 }],
  ])
})

test("the currency Cell Editor follows the Grid's locale and the column's currency", async () => {
  const { changes } = await renderProducts(
    [{ ...priceColumn, formatOptions: { currency: "EUR" } }],
    { locale: "de-DE" }
  )
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const editor = page.getByRole("textbox", { name: "Edit Price" })
  await expect.element(editor).toHaveValue("1234,50")
  await expect.element(page.getByText("€", { exact: true })).toBeVisible()

  await editor.fill("1.500,25 €")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 0)).toHaveTextContent("1.500,25 €")
  expect(changes()[0]?.[0]?.newValue).toBe(1500.25)

  await focusCell(2, 0)
  await userEvent.keyboard("12,5x{Enter}")
  await expect.element(editor).toHaveAttribute("aria-invalid", "true")
  expect(changes()).toHaveLength(1)
})

test("the percent Cell Editor edits the percentage the cell shows, in the Grid's locale", async () => {
  const { changes } = await renderProducts(
    [
      {
        accessorKey: "discount",
        header: "Discount",
        dataType: "percent",
        editable: true,
      },
    ],
    { locale: "de-DE" }
  )
  await focusCell(1, 0)
  await userEvent.keyboard("{F2}")
  const editor = page.getByRole("textbox", { name: "Edit Discount" })
  await expect.element(editor).toHaveValue("25")
  await expect.element(page.getByText("%", { exact: true })).toBeVisible()

  await editor.fill("12,5")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 0)).toHaveTextContent("12,5 %")

  await userEvent.keyboard("7 %{Enter}")
  await expect.element(cell(2, 0)).toHaveTextContent("7 %")
  expect(changes()).toEqual([
    [{ rowId: "p1", columnId: "discount", oldValue: 0.25, newValue: 0.125 }],
    [{ rowId: "p2", columnId: "discount", oldValue: 0.1, newValue: 0.07 }],
  ])
})

test("the checkbox Cell Editor toggles with Space or a click without opening an editor", async () => {
  const { changes } = await renderProducts([
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "inStock",
      header: "In stock",
      dataType: "boolean",
      editable: true,
    },
    { accessorKey: "featured", header: "Featured", dataType: "boolean" },
  ])
  const lamp = cell(1, 1).getByRole("checkbox", { name: "In stock" })
  await expect.element(lamp).toBeChecked()
  await expect.element(cell(1, 2)).toHaveTextContent("No")

  await focusCell(1, 1)
  await userEvent.keyboard(" ")
  await expect.element(lamp).not.toBeChecked()
  await expect.element(cell(1, 1)).toHaveFocus()
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-editing")

  await userEvent.keyboard("{Enter}{F2}x")
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-editing")
  await expect.element(lamp).not.toBeChecked()

  await cell(2, 1).getByRole("checkbox").click()
  await expect
    .element(cell(2, 1).getByRole("checkbox", { name: "In stock" }))
    .toBeChecked()
  expect(changes()).toEqual([
    [{ rowId: "p1", columnId: "inStock", oldValue: true, newValue: false }],
    [{ rowId: "p2", columnId: "inStock", oldValue: false, newValue: true }],
  ])
})

test("the switch Cell Editor toggles with Space or a click", async () => {
  const { changes } = await renderProducts([
    {
      accessorKey: "featured",
      header: "Featured",
      dataType: "boolean",
      cellEditor: "switch",
      editable: true,
    },
  ])
  const lamp = cell(1, 0).getByRole("switch", { name: "Featured" })
  await expect.element(lamp).not.toBeChecked()
  await focusCell(1, 0)
  await userEvent.keyboard(" ")
  await expect.element(lamp).toBeChecked()
  await expect.element(cell(1, 0)).toHaveFocus()

  await cell(2, 0).getByRole("switch").click()
  await expect.element(cell(2, 0).getByRole("switch")).not.toBeChecked()
  expect(changes()).toEqual([
    [{ rowId: "p1", columnId: "featured", oldValue: false, newValue: true }],
    [{ rowId: "p2", columnId: "featured", oldValue: true, newValue: false }],
  ])
})

test("the rating Cell Editor works from the keyboard and by clicking a star", async () => {
  const { changes } = await renderProducts([
    {
      accessorKey: "rating",
      header: "Rating",
      dataType: "number",
      cellEditor: "rating",
      editable: true,
    },
  ])
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const stars = page.getByRole("slider", { name: "Edit Rating" })
  await expect.element(stars).toHaveFocus()
  await expect.element(stars).toHaveAttribute("aria-valuetext", "3 of 5")
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(stars).toHaveAttribute("aria-valuenow", "4")
  await userEvent.keyboard("{End}{ArrowLeft}{ArrowDown}{ArrowUp}{Enter}")
  await expect.element(cell(1, 0)).toHaveTextContent("4")
  await expect.element(cell(2, 0)).toHaveFocus()

  await userEvent.keyboard("2")
  await expect.element(stars).toHaveAttribute("aria-valuenow", "2")
  await userEvent.keyboard("{Home}{Tab}")
  await expect.element(cell(2, 0)).toHaveTextContent("0")

  await cell(1, 0).dblClick()
  const star = stars
    .element()
    .querySelectorAll('[data-slot="data-grid-rating-star"]')[1]
  await userEvent.click(star!)
  await expect.element(cell(1, 0)).toHaveTextContent("2")
  expect(changes()).toEqual([
    [{ rowId: "p1", columnId: "rating", oldValue: 3, newValue: 4 }],
    [{ rowId: "p2", columnId: "rating", oldValue: null, newValue: 0 }],
    [{ rowId: "p1", columnId: "rating", oldValue: 4, newValue: 2 }],
  ])
})

test("the colour Cell Editor takes typed hex colours and has a colour picker", async () => {
  const { changes } = await renderProducts([
    {
      accessorKey: "colour",
      header: "Colour",
      cellEditor: "colour",
      editable: true,
    },
  ])
  await focusCell(1, 0)
  await userEvent.keyboard("{F2}")
  const editor = page.getByRole("textbox", { name: "Edit Colour" })
  await expect.element(editor).toHaveValue("#ff0000")
  await userEvent.keyboard("{Backspace}{Backspace}x")
  await expect.element(editor).toHaveAttribute("aria-invalid", "true")
  await editor.fill("#0F0")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 0)).toHaveTextContent("#00ff00")

  await userEvent.keyboard("#336699{Tab}")
  await expect.element(cell(2, 0)).toHaveTextContent("#336699")

  await cell(1, 0).dblClick()
  await page.getByLabelText("Pick a colour").fill("#123456")
  await expect.element(editor).toHaveValue("#123456")
  await editor.click()
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 0)).toHaveTextContent("#123456")
  expect(changes()).toEqual([
    [
      {
        rowId: "p1",
        columnId: "colour",
        oldValue: "#ff0000",
        newValue: "#00ff00",
      },
    ],
    [
      {
        rowId: "p2",
        columnId: "colour",
        oldValue: "#0000ff",
        newValue: "#336699",
      },
    ],
    [
      {
        rowId: "p1",
        columnId: "colour",
        oldValue: "#00ff00",
        newValue: "#123456",
      },
    ],
  ])
})

test("a built-in Cell Editor can be replaced by name for every column that uses it", async () => {
  await renderProducts(
    [
      {
        accessorKey: "rating",
        header: "Rating",
        cellEditor: "rating",
        editable: true,
      },
    ],
    { cellEditors: { rating: createRatingCellEditor({ max: 10 }) } }
  )
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}{End}")
  await expect
    .element(page.getByRole("slider", { name: "Edit Rating" }))
    .toHaveAttribute("aria-valuetext", "10 of 10")
})
