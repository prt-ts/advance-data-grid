import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
  price: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3, price: 20 },
  { id: "b", product: "Quiet Chair", quantity: 12, price: 80 },
  { id: "c", product: "Tall Shelf", quantity: 1, price: 150 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", size: 140 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "number", size: 90 },
]

const rowHeight = 32

function preview() {
  return document.querySelector<HTMLElement>(
    '[data-slot="data-grid-drag-preview"]'
  )
}

function previewCells() {
  return [
    ...(preview()?.querySelectorAll<HTMLElement>(
      '[data-slot="data-grid-drag-preview-cell"]'
    ) ?? []),
  ]
}

function dimmedCells(grid: Locator) {
  return [
    ...grid.element().querySelectorAll('[role="gridcell"][data-dragging]'),
  ].map((cell) => cell.textContent)
}

async function pickUp(header: Locator, over: Locator) {
  await userEvent.pointer([{ target: header, keys: "[MouseLeft>]" }])
  await userEvent.pointer([{ target: over }])
}

test("dragging a header previews the whole column at its width and row heights and dims the column until the drop", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      rowHeight={rowHeight}
      fillWidth={false}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const price = grid.getByRole("columnheader", { name: "Price" })
  const product = grid.getByRole("columnheader", { name: "Product" })

  await pickUp(price, product)

  await expect.poll(() => preview()?.textContent).toContain("Price")
  expect(previewCells().map((cell) => cell.textContent)).toEqual([
    "20",
    "80",
    "150",
  ])
  for (const cell of previewCells()) {
    const rect = cell.getBoundingClientRect()
    expect(rect.width).toBe(90)
    expect(rect.height).toBe(rowHeight)
  }
  expect(dimmedCells(grid)).toEqual(["20", "80", "150"])

  await userEvent.pointer([
    { target: product, coords: { x: 10, y: 10 }, keys: "[/MouseLeft]" },
  ])

  await expect.poll(() => preview()).toBeNull()
  expect(dimmedCells(grid)).toEqual([])
})

test("the preview draws only the rendered rows, clipped to what is in view", async () => {
  const many: Order[] = Array.from({ length: 1000 }, (_, i) => ({
    id: String(i),
    product: `Item ${i}`,
    quantity: i,
    price: i * 10,
  }))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={many}
      columns={columns}
      getRowId={(order) => order.id}
      rowHeight={rowHeight}
      fillWidth={false}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  element.scrollTop = 100 * rowHeight
  await expect
    .element(grid.getByRole("gridcell", { name: "Item 100", exact: true }))
    .toBeVisible()

  await pickUp(
    grid.getByRole("columnheader", { name: "Price" }),
    grid.getByRole("columnheader", { name: "Product" })
  )

  await expect.poll(() => previewCells().length).toBeGreaterThan(0)
  const cells = previewCells()
  expect(cells.length).toBeLessThan(40)
  const texts = cells.map((cell) => cell.textContent)
  expect(texts).toContain("1,000")
  expect(texts).not.toContain("0")
  // rows line up with the grid's rows and stop at the bottom of the view
  const first = cells.find((cell) => cell.textContent === "1,000")!
  const gridCell = grid.getByRole("gridcell", { name: "1,000" }).element()
  expect(first.getBoundingClientRect().top).toBe(
    gridCell.getBoundingClientRect().top
  )
  const clip = first.parentElement!.parentElement!
  const view = element.getBoundingClientRect()
  expect(clip.getBoundingClientRect().bottom).toBe(
    view.top + element.clientTop + element.clientHeight
  )

  await userEvent.keyboard("{Escape}")
  await expect.poll(() => preview()).toBeNull()
})

interface Sales {
  id: string
  region: string
  jan: number
  feb: number
  apr: number
}

const sales: Sales[] = [
  { id: "n", region: "North", jan: 1, feb: 2, apr: 4 },
  { id: "s", region: "South", jan: 5, feb: 6, apr: 8 },
]

const salesColumns: DataGridColumnDef<Sales>[] = [
  { accessorKey: "region", header: "Region" },
  {
    id: "q1",
    header: "Q1",
    columns: [
      { accessorKey: "jan", header: "Jan" },
      { accessorKey: "feb", header: "Feb" },
    ],
  },
  { id: "q2", header: "Q2", columns: [{ accessorKey: "apr", header: "Apr" }] },
]

function previewHeaders() {
  return [
    ...(preview()?.querySelectorAll(
      '[data-slot="data-grid-drag-preview-header"]'
    ) ?? []),
  ].map((header) => header.textContent)
}

test("dragging a Column Group header previews all its columns and dims them; Escape restores them", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={salesColumns}
      getRowId={(row) => row.id}
      rowHeight={rowHeight}
      defaultColumn={{ size: 70 }}
      fillWidth={false}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const q1 = grid.getByRole("columnheader", { name: "Q1" })
  ;(q1.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")

  await expect.poll(previewHeaders).toEqual(["Q1", "Jan", "Feb"])
  expect(previewCells().map((cell) => cell.textContent)).toEqual([
    "1",
    "2",
    "5",
    "6",
  ])
  expect(preview()!.getBoundingClientRect().width).toBe(140)
  expect(dimmedCells(grid)).toEqual(["1", "2", "5", "6"])
  await expect
    .element(grid.getByRole("columnheader", { name: "Jan" }))
    .toHaveAttribute("data-dragging")

  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(previewHeaders).toEqual(["Q1", "Jan", "Feb"])
  await userEvent.keyboard("{Escape}")

  await expect.poll(() => preview()).toBeNull()
  expect(dimmedCells(grid)).toEqual([])
  await expect
    .element(grid.getByRole("columnheader", { name: "Jan" }))
    .not.toHaveAttribute("data-dragging")
  await expect
    .poll(() =>
      [...document.querySelectorAll("[role=status]")].map(
        (status) => status.textContent
      )
    )
    .toContainEqual(expect.stringMatching(/Q1/))
})

interface Sale {
  id: string
  region: string
  rep: string
  amount: number
}

const regionSales: Sale[] = [
  { id: "1", region: "East", rep: "Ana", amount: 10 },
  { id: "2", region: "East", rep: "Ben", amount: 20 },
  { id: "3", region: "East", rep: "Cy", amount: 30 },
  { id: "4", region: "West", rep: "Dee", amount: 40 },
]

test("a pinned column with merged cells previews its merges in a right-to-left grid", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={regionSales}
      columns={[
        { accessorKey: "rep", header: "Rep" },
        { accessorKey: "region", header: "Region", spanRows: true },
        { accessorKey: "amount", header: "Amount", dataType: "number" },
      ]}
      getRowId={(sale) => sale.id}
      rowHeight={rowHeight}
      direction="rtl"
      defaultColumn={{ size: 80 }}
      initialState={{ columnPinning: { start: ["region"], end: [] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const region = grid.getByRole("columnheader", { name: "Region" })
  ;(region.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")

  await expect.poll(() => previewCells().length).toBe(2)
  expect(preview()).toHaveAttribute("dir", "rtl")
  const [east, west] = previewCells()
  expect(east!.textContent).toBe("East")
  expect(east!.getBoundingClientRect().height).toBe(3 * rowHeight)
  expect(west!.textContent).toBe("West")
  const header = region.element().getBoundingClientRect()
  expect(east!.getBoundingClientRect().right).toBe(header.right)
  expect(dimmedCells(grid)).toEqual(["East", "West"])

  await userEvent.keyboard("{Escape}")
  await expect.poll(() => preview()).toBeNull()
})

test("the preview shows aggregated Group Row cells, Find matches and the Cell Range like the column", async () => {
  interface Item {
    id: string
    category: string
    product: string
    quantity: number
  }
  const items: Item[] = [
    { id: "a", category: "Lighting", product: "Red Lamp", quantity: 3 },
    { id: "b", category: "Lighting", product: "Blue Lamp", quantity: 4 },
    { id: "c", category: "Seating", product: "Chair", quantity: 12 },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={[
        { accessorKey: "category", header: "Category", size: 120 },
        { accessorKey: "product", header: "Product", size: 120 },
        {
          accessorKey: "quantity",
          header: "Quantity",
          dataType: "number",
          aggregationFn: "sum",
          size: 100,
        },
      ]}
      getRowId={(item) => item.id}
      rowHeight={rowHeight}
      initialState={{
        grouping: ["category"],
        expanded: true,
        find: { open: true, query: "4" },
      }}
      style={{ height: 300, width: 380 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Items" })
  await userEvent.click(
    grid
      .element()
      .querySelector<HTMLElement>(
        '[role="gridcell"][data-row-id="a"][data-column-id="quantity"]'
      )!
  )
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")

  await pickUp(
    grid.getByRole("columnheader", { name: "Quantity" }),
    grid.getByRole("columnheader", { name: "Product" })
  )
  await expect.poll(() => preview()?.textContent).toContain("Quantity")
  const texts = (selector: string) =>
    previewCells()
      .filter((cell) => cell.matches(selector))
      .map((cell) => cell.textContent)
  expect(texts("*")).toEqual(["7", "3", "4", "12", "12"])
  expect(texts("[data-find-match]")).toEqual(["4"])
  expect(texts("[data-in-range]")).toEqual(["3", "4"])
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => preview()).toBeNull()
})

test("the preview keeps the look it was picked up with while it drops", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      groupPanel
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 400 }}
    />
  )
  const product = screen
    .getByRole("grid", { name: "Orders" })
    .getByRole("columnheader", { name: "Product" })
  ;(product.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await expect.poll(() => preview()?.textContent).toContain("Red Lamp")
  await userEvent.keyboard("{ArrowUp}")

  const pickedUp = preview()?.textContent
  const seen = new Set<string | null | undefined>()
  const observer = new MutationObserver(() => {
    if (preview()) seen.add(preview()?.textContent)
  })
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
  })
  await userEvent.keyboard("{ }")
  // grouping empties the column's cells, which the preview must not follow
  await expect.poll(preview).toBeNull()
  observer.disconnect()

  expect([...seen]).toEqual([pickedUp])
})

test("the preview's cells line up below tall headers and the Filter Row", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      headerHeight={104}
      enableFilterRow
      style={{ height: 400, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const price = grid.getByRole("columnheader", { name: "Price" })
  const topOf = (element: Element) => element.getBoundingClientRect().top
  await pickUp(price, grid.getByRole("columnheader", { name: "Product" }))
  await expect.poll(() => previewCells().length).toBe(3)
  const cell = grid.getByRole("gridcell", { name: "20", exact: true })
  expect(topOf(previewCells()[0]!) - topOf(preview()!)).toBeCloseTo(
    topOf(cell.element()) - topOf(price.element()),
    0
  )
  await userEvent.keyboard("{Escape}")
})
