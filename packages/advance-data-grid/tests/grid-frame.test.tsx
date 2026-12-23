import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Sale {
  id: string
  region: string
  product: string
  units: number
  price: number
}

const sales: Sale[] = [
  { id: "1", region: "North", product: "Lamp", units: 3, price: 20 },
  { id: "2", region: "South", product: "Chair", units: 5, price: 80 },
  { id: "3", region: "North", product: "Chair", units: 2, price: 80 },
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  {
    id: "item",
    header: "Item",
    columns: [
      { accessorKey: "product", header: "Product" },
      { accessorKey: "units", header: "Units", dataType: "number" },
    ],
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "number",
    aggregationFn: undefined,
  },
]

beforeEach(async () => {
  await page.viewport(1200, 900)
})

const renderSales = (
  props: Partial<React.ComponentProps<typeof DataGrid<Sale>>> = {}
) =>
  render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      sidePanel={{ defaultOpenPanel: "columns" }}
      style={{ height: 800, width: 1100 }}
      {...props}
    />
  )

const panel = () => page.getByRole("region", { name: "Columns" })
const panelRows = () =>
  Array.from(
    panel()
      .element()
      .querySelectorAll("[data-slot=data-grid-columns-panel-item]"),
    (item) => item.textContent
  )
const headerNames = () =>
  Array.from(
    document.querySelectorAll(
      '[data-slot="data-grid"] [role=columnheader][data-column-id]'
    ),
    (header) => header.getAttribute("data-column-id")
  )
const areaIds = (name: string) =>
  Array.from(
    panel()
      .getByRole("list", { name })
      .element()
      .querySelectorAll("[data-slot=data-grid-pivot-panel-chip]"),
    (chip) => chip.getAttribute("data-column-id")
  )

test("the toolbar, grid, side panel and status bar share one frame of the size asked for", async () => {
  await renderSales({ groupPanel: true, quickSearch: true, statusBar: true })
  const frame = document.querySelector('[data-slot="data-grid-frame"]')!
  const { width, height } = frame.getBoundingClientRect()
  expect([width, height]).toEqual([1100, 800])
  for (const slot of [
    "data-grid-toolbar",
    "data-grid-group-panel",
    "data-grid",
    "data-grid-side-panel",
    "data-grid-status-bar",
  ]) {
    expect(frame.querySelector(`[data-slot="${slot}"]`), slot).not.toBeNull()
  }
  expect(frame.scrollHeight).toBe(frame.clientHeight)
})

test("the status bar shows the number of rows, and how many a filter leaves", async () => {
  await renderSales({ statusBar: true, quickSearch: true })
  const bar = page.getByRole("group", { name: "Status bar" })
  await expect.element(bar).toHaveTextContent("Rows: 3")
  await page
    .getByRole("searchbox", { name: "Search", exact: true })
    .fill("chair")
  await expect.element(bar).toHaveTextContent("Rows: 2 of 3")
})

test("the columns panel shows Column Groups as a tree that collapses and hides together", async () => {
  await renderSales()
  expect(panelRows()).toEqual(["Region", "Item", "Product", "Units", "Price"])

  await panel().getByRole("button", { name: "Collapse Item" }).click()
  expect(panelRows()).toEqual(["Region", "Item", "Price"])
  await panel().getByRole("checkbox", { name: "Item" }).click()
  await expect.poll(headerNames).toEqual(["region", "price"])

  await panel().getByRole("button", { name: "Expand Item" }).click()
  await panel().getByRole("checkbox", { name: "Units" }).click()
  await expect.poll(headerNames).toEqual(["region", "units", "price"])
  await expect
    .element(panel().getByRole("checkbox", { name: "Item" }))
    .toHaveAttribute("aria-checked", "mixed")
})

test("a Column Group moves with its columns in the columns panel", async () => {
  await renderSales()
  const handle = panel().getByRole("button", { name: "Move Item", exact: true })
  ;(handle.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")
  await expect
    .poll(headerNames)
    .toEqual(["product", "units", "region", "price"])
  expect(panelRows()).toEqual(["Item", "Product", "Units", "Region", "Price"])
})

test("columns are dragged from the list into Row groups, and Values sets their Aggregation", async () => {
  await renderSales()
  const region = panel().element().getBoundingClientRect()
  const list = panel()
    .getByRole("list", { name: "Row groups" })
    .element()
    .getBoundingClientRect()
  const at = (dy: number) => ({
    target: panel(),
    coords: {
      x: list.left + 40 - region.left,
      y: list.top + dy - region.top,
    },
  })
  await userEvent.pointer([
    {
      target: panel().getByRole("button", { name: "Move Region", exact: true }),
      keys: "[MouseLeft>]",
    },
  ])
  await userEvent.pointer([at(4)])
  await userEvent.pointer([at(20)])
  await userEvent.pointer([{ ...at(20), keys: "[/MouseLeft]" }])
  await expect.poll(() => areaIds("Row groups")).toEqual(["region"])
  const north = page.getByRole("row", { name: /North \(2\)/ })
  await expect.poll(() => north.element().textContent).toMatch(/5$/)
  expect(areaIds("Values")).toEqual(["units"])

  // dnd-kit swallows clicks for 50ms after a drag
  await new Promise((resolve) => setTimeout(resolve, 100))
  await userEvent.selectOptions(
    panel().getByRole("combobox", { name: "Aggregation for Units" }),
    "max"
  )
  await expect.poll(() => north.element().textContent).toMatch(/3$/)
  await panel()
    .getByRole("button", { name: "Remove Units from Values" })
    .click()
  expect(areaIds("Values")).toEqual([])
  await expect.poll(() => north.element().textContent).toMatch(/\(2\)$/)
})

test("in Pivot Mode ticking a column adds it to the pivot", async () => {
  await renderSales()
  await panel().getByRole("switch", { name: "Pivot Mode" }).click()
  await panel().getByRole("checkbox", { name: "Region" }).click()
  await panel().getByRole("checkbox", { name: "Units" }).click()
  await expect.poll(() => areaIds("Row groups")).toEqual(["region"])
  expect(areaIds("Values")).toEqual(["units"])
  await panel().getByRole("checkbox", { name: "Units" }).click()
  await expect.poll(() => areaIds("Values")).toEqual([])
})
