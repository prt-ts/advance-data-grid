import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
  type PasteRejection,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  stock: number
  price: number
  added: Date | null
  active: boolean | null
}

const products: Product[] = [
  {
    id: "p1",
    name: "Lamp",
    stock: 3,
    price: 20,
    added: new Date(2024, 0, 15),
    active: true,
  },
  {
    id: "p2",
    name: "Chair",
    stock: 12,
    price: 45.5,
    added: new Date(2024, 1, 1),
    active: false,
  },
  {
    id: "p3",
    name: "Desk",
    stock: 5,
    price: 120,
    added: new Date(2024, 2, 9),
    active: true,
  },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", editable: true },
  { accessorKey: "stock", header: "Stock", dataType: "number", editable: true },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    editable: true,
  },
  { accessorKey: "added", header: "Added", dataType: "date", editable: true },
  {
    accessorKey: "active",
    header: "Active",
    dataType: "boolean",
    editable: true,
  },
]

interface Received {
  transactions: EditTransaction[]
  rejections: PasteRejection[][]
}

function Products({
  received,
  copyHeaders,
}: {
  received: Received
  copyHeaders?: boolean
}) {
  const [data, setData] = useState(products)
  return (
    <DataGrid
      aria-label="Products"
      data={data}
      columns={columns}
      getRowId={(product) => product.id}
      copyHeaders={copyHeaders}
      onPasteRejected={(rejected) => received.rejections.push(rejected)}
      onEditTransaction={(transaction) => {
        received.transactions.push(transaction)
        setData((rows) =>
          applyEditTransactionToRows(rows, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 900 }}
    />
  )
}

async function renderProducts(copyHeaders?: boolean) {
  const received: Received = { transactions: [], rejections: [] }
  await render(<Products received={received} copyHeaders={copyHeaders} />)
  return received
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

// The browser fires these at the page when the user presses Ctrl/Cmd+C, X or V.
function clipboard(type: "copy" | "cut" | "paste", text?: string) {
  const data = new DataTransfer()
  if (text !== undefined) data.setData("text/plain", text)
  document.activeElement?.dispatchEvent(
    new ClipboardEvent(type, {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
    })
  )
  return data
}

async function focusCell(row: number, column: number) {
  await cell(row, column).click()
  await expect.element(cell(row, column)).toHaveFocus()
}

test("copying a Cell Range writes tab-separated text and an HTML table", async () => {
  await renderProducts()
  await focusCell(1, 0)
  await userEvent.keyboard(
    "{Shift>}{ArrowRight}{ArrowRight}{ArrowDown}{/Shift}"
  )

  const data = clipboard("copy")
  expect(data.getData("text/plain")).toBe("Lamp\t3\t$20.00\nChair\t12\t$45.50")
  const html = data.getData("text/html")
  expect(html).toContain("<table>")
  expect(html).toContain("<td>Chair</td><td>12</td><td>$45.50</td>")
})

test("copying with headers writes the column headers first", async () => {
  await renderProducts(true)
  await focusCell(2, 0)
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}")

  const data = clipboard("copy")
  expect(data.getData("text/plain")).toBe("Name\tStock\nChair\t12")
  expect(data.getData("text/html")).toContain("<th>Name</th><th>Stock</th>")
})

test("pasting from a spreadsheet converts each column's type and reports cells that fail", async () => {
  const received = await renderProducts()
  await focusCell(2, 0)

  clipboard(
    "paste",
    "Sofa\t7\t$1,250.00\t3/4/2024\tTRUE\r\nShelf\tmany\t$9.99\tsoon\tNo\r\n"
  )

  await expect.element(cell(2, 0)).toHaveTextContent("Sofa")
  await expect.element(cell(2, 1)).toHaveTextContent("7")
  await expect.element(cell(2, 2)).toHaveTextContent("$1,250.00")
  await expect.element(cell(2, 3)).toHaveTextContent("Mar 4, 2024")
  await expect.element(cell(2, 4).getByRole("checkbox")).toBeChecked()
  await expect.element(cell(3, 0)).toHaveTextContent("Shelf")
  await expect.element(cell(3, 1)).toHaveTextContent("5")
  await expect.element(cell(3, 3)).toHaveTextContent("Mar 9, 2024")
  await expect.element(cell(3, 4).getByRole("checkbox")).not.toBeChecked()

  expect(received.transactions).toHaveLength(1)
  const [transaction] = received.transactions
  expect(transaction?.source).toBe("paste")
  expect(transaction?.changes).toContainEqual({
    rowId: "p2",
    columnId: "price",
    oldValue: 45.5,
    newValue: 1250,
  })
  expect(transaction?.changes).toContainEqual({
    rowId: "p2",
    columnId: "added",
    oldValue: new Date(2024, 1, 1),
    newValue: new Date(2024, 2, 4),
  })
  expect(received.rejections).toEqual([
    [
      { rowId: "p3", columnId: "stock", text: "many", reason: "invalid" },
      { rowId: "p3", columnId: "added", text: "soon", reason: "invalid" },
    ],
  ])
})

test("a single value fills the selected Cell Range; a bigger paste stops at the edge of the Grid", async () => {
  const received = await renderProducts()
  await focusCell(1, 1)
  await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}")

  clipboard("paste", "0\r\n")
  await expect.element(cell(1, 1)).toHaveTextContent("0")
  await expect.element(cell(2, 1)).toHaveTextContent("0")
  await expect.element(cell(3, 1)).toHaveTextContent("0")

  await focusCell(2, 3)
  clipboard("paste", "x\tTRUE\tignored\ny\tFALSE\tignored\nz\tz\tz")
  await expect.element(cell(2, 4).getByRole("checkbox")).toBeChecked()
  await expect.element(cell(3, 4).getByRole("checkbox")).not.toBeChecked()
  await expect.element(cell(3, 3)).toHaveTextContent("Mar 9, 2024")

  expect(received.transactions.map((t) => t.changes.length)).toEqual([3, 2])
  expect(received.rejections).toEqual([
    [
      { rowId: "p2", columnId: "added", text: "x", reason: "invalid" },
      { rowId: "p3", columnId: "added", text: "y", reason: "invalid" },
    ],
  ])
})

test("cut clears the source cells when the paste happens, and one undo reverts it", async () => {
  const received = await renderProducts()
  await focusCell(1, 0)
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}")
  const data = clipboard("cut")
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")

  await focusCell(3, 0)
  clipboard("paste", data.getData("text/plain"))
  await expect.element(cell(3, 0)).toHaveTextContent("Lamp")
  await expect.element(cell(3, 1)).toHaveTextContent("3")
  await expect.element(cell(1, 0)).toHaveTextContent("")
  await expect.element(cell(1, 1)).toHaveTextContent("")
  expect(received.transactions.map((t) => t.source)).toEqual(["cut"])
  expect(received.transactions[0]?.changes).toEqual([
    { rowId: "p3", columnId: "name", oldValue: "Desk", newValue: "Lamp" },
    { rowId: "p3", columnId: "stock", oldValue: 5, newValue: 3 },
    { rowId: "p1", columnId: "name", oldValue: "Lamp", newValue: null },
    { rowId: "p1", columnId: "stock", oldValue: 3, newValue: null },
  ])

  await userEvent.keyboard("{Control>}z{/Control}")
  await expect.element(cell(1, 0)).toHaveTextContent("Lamp")
  await expect.element(cell(3, 0)).toHaveTextContent("Desk")
  await expect.element(cell(3, 1)).toHaveTextContent("5")
})

test("a date pasted as the Grid shows it, with the month's name, is read as a date", async () => {
  const received = await renderProducts()
  await focusCell(2, 3)

  clipboard("paste", "Mar 4, 2024\r\n")
  await expect.element(cell(2, 3)).toHaveTextContent("Mar 4, 2024")
  expect(received.transactions[0]?.changes).toContainEqual({
    rowId: "p2",
    columnId: "added",
    oldValue: new Date(2024, 1, 1),
    newValue: new Date(2024, 2, 4),
  })
  expect(received.rejections).toEqual([])
})

test("paste leaves the cells hidden under a merged cell alone", async () => {
  const received: Received = { transactions: [], rejections: [] }
  await render(
    <DataGrid
      aria-label="Merged"
      data={[
        { id: "a", region: "East", rep: "Ana" },
        { id: "b", region: "East", rep: "Ben" },
        { id: "c", region: "West", rep: "Cy" },
      ]}
      columns={[
        {
          accessorKey: "region",
          header: "Region",
          spanRows: true,
          editable: true,
        },
        { accessorKey: "rep", header: "Rep", editable: true },
      ]}
      getRowId={(row) => row.id}
      onEditTransaction={(transaction) =>
        received.transactions.push(transaction)
      }
      onPasteRejected={(rejected) => received.rejections.push(rejected)}
      style={{ height: 300, width: 400 }}
    />
  )
  await cell(1, 0).click()
  await expect.element(cell(1, 0)).toHaveFocus()
  clipboard("paste", "North\tX\nSouth\tY\nWales\tZ")

  await expect.poll(() => received.transactions.length).toBe(1)
  expect(
    received.transactions[0]!.changes.map((c) => [c.rowId, c.columnId])
  ).toEqual([
    ["a", "region"],
    ["a", "rep"],
    ["b", "rep"],
    ["c", "region"],
    ["c", "rep"],
  ])
  expect(received.rejections).toEqual([])
})
