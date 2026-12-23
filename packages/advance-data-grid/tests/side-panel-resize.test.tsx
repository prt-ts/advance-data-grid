import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { afterEach, beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Order {
  id: string
  product: string
}

const orders: Order[] = [{ id: "a", product: "Red Lamp" }]
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
]

beforeEach(async () => {
  await page.viewport(1200, 700)
})
afterEach(() => {
  document.documentElement.dir = ""
})

const renderOrders = (
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>> = {}
) =>
  render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 1000 }}
      sidePanel
      {...props}
    />
  )

const sideWidth = () =>
  Math.round(
    document
      .querySelector('[data-slot="data-grid-side-panel"]')!
      .getBoundingClientRect().width
  )
const handle = () => page.getByRole("separator", { name: "Resize side panel" })
const button = () => page.getByRole("button", { name: "Columns" })

async function drag(by: number) {
  const frame = page.elementLocator(document.body)
  const box = handle().element().getBoundingClientRect()
  const body = document.body.getBoundingClientRect()
  const at = (x: number) => ({
    target: frame,
    coords: { x: box.left + x - body.left, y: box.top + 100 - body.top },
  })
  await userEvent.pointer([at(0)])
  await userEvent.pointer([{ ...at(0), keys: "[MouseLeft>]" }])
  await userEvent.pointer([at(by / 2)])
  await userEvent.pointer([at(by)])
  await userEvent.pointer([{ ...at(by), keys: "[/MouseLeft]" }])
}

test("dragging the handle resizes the open side panel, which keeps its width when reopened", async () => {
  await renderOrders()
  await expect.poll(sideWidth).toBe(36)
  expect(handle().query()).toBeNull()

  await button().click()
  await expect.poll(sideWidth).toBe(292)
  await drag(-100)
  await expect.poll(sideWidth).toBeGreaterThan(385)
  const width = sideWidth()
  expect(width).toBeLessThan(400)

  await button().click()
  await expect.poll(sideWidth).toBe(36)
  await button().click()
  await expect.poll(sideWidth).toBe(width)
})

test("the side panel stops at its smallest width", async () => {
  await renderOrders({ sidePanel: { defaultOpenPanel: "columns" } })
  await expect.poll(sideWidth).toBe(292)
  await drag(250)
  await expect.poll(sideWidth).toBe(208)
})

test("the handle resizes from the keyboard", async () => {
  await renderOrders({ sidePanel: { defaultOpenPanel: "columns" } })
  await expect.poll(sideWidth).toBe(292)
  ;(handle().element() as HTMLElement).focus()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.poll(sideWidth).toBeGreaterThan(292)
})

test("dragging follows the pointer in a right-to-left page", async () => {
  document.documentElement.dir = "rtl"
  await renderOrders({
    direction: "rtl",
    sidePanel: { defaultOpenPanel: "columns" },
  })
  await expect.poll(sideWidth).toBe(292)
  await drag(100)
  await expect.poll(sideWidth).toBeGreaterThan(385)
})
