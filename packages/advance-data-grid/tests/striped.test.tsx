import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { expect, test } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Lamp", quantity: 3 },
  { id: "b", product: "Chair", quantity: 12 },
  { id: "c", product: "Desk", quantity: 7 },
]
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Order" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity" },
]

const renderOrders = (
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>>
) =>
  render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300 }}
      {...props}
    />
  )

const cell = (name: string) =>
  page.getByRole("gridcell", { name, exact: true }).element()
const isTinted = (element: Element) =>
  getComputedStyle(element).backgroundImage !== "none"

test("without striped nothing is tinted", async () => {
  await renderOrders({})
  expect(["a", "Lamp", "Chair"].map((name) => isTinted(cell(name)))).toEqual([
    false,
    false,
    false,
  ])
})

test("striped columns tint every other column", async () => {
  await renderOrders({ striped: "columns" })
  expect(["a", "Lamp", "3"].map((name) => isTinted(cell(name)))).toEqual([
    false,
    true,
    false,
  ])
  expect(isTinted(cell("Chair"))).toBe(true)
})

test("a hidden column doesn't break the stripes", async () => {
  await renderOrders({
    striped: "columns",
    initialState: { columnVisibility: { product: false } },
  })
  expect(["a", "3"].map((name) => isTinted(cell(name)))).toEqual([false, true])
})

test("striped rows tint every other row, pinned cells included, and keep the selection color", async () => {
  await renderOrders({
    striped: "rows",
    enableRowSelection: true,
    initialState: {
      columnPinning: { start: ["id"], end: [] },
      rowSelection: { b: true },
    },
  })
  const row = (name: string) => cell(name).closest('[role="row"]')!
  expect(["Lamp", "Chair", "Desk"].map((name) => isTinted(row(name)))).toEqual([
    false,
    true,
    false,
  ])
  expect(isTinted(cell("b"))).toBe(true)
  expect(isTinted(cell("a"))).toBe(false)
  expect(getComputedStyle(row("Chair")).backgroundColor).not.toBe(
    getComputedStyle(row("Lamp")).backgroundColor
  )
})
