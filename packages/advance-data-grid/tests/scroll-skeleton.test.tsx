import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { expect, test } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  [field: string]: string
}

const fields = Array.from({ length: 30 }, (_, index) => `field${index}`)
const orders: Order[] = Array.from({ length: 2_000 }, (_, index) => ({
  id: `o${index}`,
  ...Object.fromEntries(fields.map((field) => [field, `${field} ${index}`])),
}))
const columns: DataGridColumnDef<Order>[] = fields.map((field) => ({
  accessorKey: field,
  header: field,
  size: 120,
}))

const box = (slot: string) =>
  document.querySelector(`[data-slot="${slot}"]`)!.getBoundingClientRect()
const scroller = () =>
  [...document.querySelectorAll<HTMLElement>("*")].find(
    (element) =>
      element.scrollHeight > element.clientHeight + 1_000 &&
      /auto|scroll/.test(getComputedStyle(element).overflowY)
  )!

// the skeleton may only show where nothing is rendered yet
function expectCovered() {
  const cover = box("data-grid-scroll-skeleton-cover")
  const rows = [...document.querySelectorAll('[data-slot="data-grid-row"]')]
  const first = rows[0]!.getBoundingClientRect()
  const last = rows.at(-1)!.getBoundingClientRect()
  expect(cover.top).toBeCloseTo(first.top, 0)
  expect(cover.bottom).toBeCloseTo(last.bottom, 0)
  const view = scroller().getBoundingClientRect()
  expect(cover.left).toBeLessThanOrEqual(view.left + 2)
  expect(cover.right).toBeGreaterThanOrEqual(view.right - 20)
}

test("a skeleton lies behind the whole Grid, covered where rows are rendered", async () => {
  await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 400, width: 700 }}
    />
  )
  await expect
    .element(page.getByRole("gridcell", { name: "field0 0", exact: true }))
    .toBeVisible()
  const skeleton = box("data-grid-scroll-skeleton")
  expect(skeleton.height).toBe(2_000 * 36)
  expect(skeleton.width).toBe(30 * 120)
  expectCovered()

  scroller().scrollTo(1_800, 40_000)
  await expect
    .element(page.getByRole("gridcell", { name: "field17 1115", exact: true }))
    .toBeVisible()
  expectCovered()
})

test("without rows there is no skeleton behind the message", async () => {
  await render(
    <DataGrid aria-label="Orders" data={[] as Order[]} columns={columns} />
  )
  await expect.element(page.getByText("No rows").first()).toBeVisible()
  expect(
    document.querySelector('[data-slot="data-grid-scroll-skeleton"]')
  ).toBeNull()
})
