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

const endLine = (element: Element) =>
  parseFloat(getComputedStyle(element).borderInlineEndWidth)

test("bordered draws a line after every cell: header, filter row, body and totals", async () => {
  await page.viewport(1000, 700)
  const props: Parameters<typeof renderOrders>[0] = {
    enableFilterRow: true,
    grandTotalRow: "bottom",
    initialState: { columnPinning: { start: ["id"], end: ["quantity"] } },
  }
  const screen = await renderOrders(props)
  const cells = () => [
    ...page
      .getByRole("grid")
      .element()
      .querySelectorAll('[role="gridcell"], [role="columnheader"]'),
  ]
  const middle = () =>
    cells().filter((item) => !item.hasAttribute("data-pinned-edge"))
  const kinds = () => new Set(cells().map((item) => item.closest("[role=row]")))
  await expect.poll(() => kinds().size).toBe(6)
  expect(middle().map(endLine).some(Boolean)).toBe(false)
  const heights = cells().map((item) => item.clientHeight)
  await screen.unmount()

  await renderOrders({ ...props, bordered: true, striped: "rows" })
  await expect.poll(() => kinds().size).toBe(6)
  // the last scrolling column leaves its line to the end-pinned one
  const isBeside = (item: Element) => item.getAttribute("aria-colindex") === "2"
  const own = cells().filter((item) => !isBeside(item))
  expect(own.map(endLine).every((width) => width === 1)).toBe(true)
  const beside = cells().filter(isBeside)
  expect(beside).toHaveLength(6)
  expect(beside.map(endLine).some(Boolean)).toBe(false)
  // pinned columns have one line, not two
  expect(getComputedStyle(cell("a")).boxShadow).not.toContain("inset")
  expect(cells().map((item) => item.clientHeight)).toEqual(heights)
  expect(isTinted(cell("Chair").closest('[role="row"]')!)).toBe(true)
})
