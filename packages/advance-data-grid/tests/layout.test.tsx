import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type DataGridLayout,
} from "@prt-ts/advance-data-grid"
import {
  useDataGrid,
  type SortingState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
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
  { id: "c", product: "Blue Desk", quantity: 7, price: 150 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "number" },
]

async function renderOrders(
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>> = {}
) {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 700 }}
      {...props}
    />
  )
  return { screen, grid: screen.getByRole("grid", { name: "Orders" }) }
}

function headerNames(grid: Locator) {
  return grid
    .getByRole("columnheader")
    .elements()
    .map((header) => header.textContent)
}

function firstColumnValues(grid: Locator) {
  return grid
    .getByRole("row")
    .elements()
    .slice(1)
    .map((row) => row.querySelector("[role=gridcell]")?.textContent)
}

test("the consumer receives the layout as JSON each time the user changes it", async () => {
  const layouts: DataGridLayout[] = []
  const { grid } = await renderOrders({
    onLayoutChange: (layout) => layouts.push(layout),
  })

  await userEvent.click(
    grid.getByRole("button", { name: "Quantity", exact: true })
  )

  await expect
    .poll(() => layouts.at(-1)?.sorting)
    .toEqual([{ id: "quantity", desc: false }])
  const saved = JSON.parse(JSON.stringify(layouts.at(-1)))
  expect(saved).toMatchObject({
    columnOrder: [],
    columnSizing: {},
    columnVisibility: {},
    columnPinning: { start: [], end: [] },
    sorting: [{ id: "quantity", desc: false }],
    columnFilters: [],
    grouping: [],
  })
})

test("a saved layout comes back when the grid is created, skipping columns that no longer exist", async () => {
  const saved: DataGridLayout = JSON.parse(
    JSON.stringify({
      columnOrder: ["price", "discontinued", "product", "quantity"],
      columnSizing: { product: 260, discontinued: 90 },
      columnVisibility: { quantity: false, discontinued: false },
      columnPinning: { start: ["discontinued"], end: [] },
      sorting: [
        { id: "discontinued", desc: true },
        { id: "price", desc: true },
      ],
      columnFilters: [{ id: "discontinued", value: "x" }],
      grouping: ["discontinued"],
    })
  )
  const { grid } = await renderOrders({ initialLayout: saved })

  await expect.poll(() => headerNames(grid)).toEqual(["Price", "Product"])
  expect(firstColumnValues(grid)).toEqual(["150", "80", "20"])
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toHaveStyle({ width: "260px" })
})

test("code saves the layout, and restoring it puts the grid back and tells controlled state", async () => {
  const sortingChanges: SortingState[] = []
  let saved = ""
  function Host() {
    const [sorting, setSorting] = useState<SortingState>([
      { id: "price", desc: true },
    ])
    const grid = useDataGrid({
      data: orders,
      columns,
      getRowId: (order) => order.id,
      state: { sorting },
      onSortingChange: (updater) =>
        setSorting((previous) => {
          const next =
            typeof updater === "function" ? updater(previous) : updater
          sortingChanges.push(next)
          return next
        }),
    })
    return (
      <>
        <button onClick={() => (saved = JSON.stringify(grid.getLayout()))}>
          Save
        </button>
        <button onClick={() => grid.setLayout(JSON.parse(saved))}>
          Restore
        </button>
        <button
          onClick={() => {
            grid.setColumnVisibility({ price: false })
            grid.setSorting([{ id: "product", desc: true }])
          }}
        >
          Change
        </button>
        <DataGridRoot
          grid={grid}
          aria-label="Orders"
          style={{ height: 300, width: 700 }}
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<Host />)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await screen.getByRole("button", { name: "Save" }).click()
  await screen.getByRole("button", { name: "Change" }).click()
  await expect.poll(() => headerNames(grid)).toEqual(["Product", "Quantity"])
  expect(firstColumnValues(grid)).toEqual([
    "Red Lamp",
    "Quiet Chair",
    "Blue Desk",
  ])

  await screen.getByRole("button", { name: "Restore" }).click()

  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Product", "Quantity", "Price"])
  expect(firstColumnValues(grid)).toEqual([
    "Blue Desk",
    "Quiet Chair",
    "Red Lamp",
  ])
  expect(sortingChanges.at(-1)).toEqual([{ id: "price", desc: true }])
})

test("the chosen Aggregations are saved and come back with the layout", async () => {
  // in a narrower page, clicks scroll it and the menu moves with its header
  await page.viewport(1000, 700)
  const layouts: DataGridLayout[] = []
  const { screen } = await renderOrders({
    initialState: { grouping: ["product"] },
    onLayoutChange: (layout) => layouts.push(layout),
  })
  await page
    .getByRole("columnheader", { name: "Quantity", exact: true })
    .getByRole("button", { name: "Column menu" })
    .click()
  await page.getByRole("menuitem", { name: "Aggregation" }).click()
  await page.getByRole("menuitemcheckbox", { name: "Max" }).click()
  await expect
    .poll(() => layouts.at(-1)?.columnAggregation)
    .toEqual({ quantity: "max" })
  const saved = JSON.parse(JSON.stringify(layouts.at(-1))) as DataGridLayout
  await screen.unmount()

  const restored: DataGridLayout[] = []
  await renderOrders({
    initialLayout: {
      ...saved,
      columnAggregation: { quantity: "max", gone: "sum", price: 5 },
    },
    onLayoutChange: (layout) => restored.push(layout),
  })
  await page
    .getByRole("columnheader", { name: "Price", exact: true })
    .getByRole("button", { name: "Column menu" })
    .click()
  await page.getByRole("menuitem", { name: "Aggregation" }).click()
  await page.getByRole("menuitemcheckbox", { name: "Sum" }).click()
  await expect
    .poll(() => restored.at(-1)?.columnAggregation)
    .toEqual({ quantity: "max", price: "sum" })
})

test("the Advanced Filter is saved and comes back with the layout, without columns that no longer exist", async () => {
  const price = {
    kind: "condition" as const,
    columnId: "price",
    condition: "greaterThan",
    values: [100],
  }
  const quantity = {
    kind: "condition" as const,
    columnId: "quantity",
    condition: "lessThan",
    values: [5],
  }
  const advancedFilter = {
    kind: "group" as const,
    join: "or" as const,
    children: [price, quantity],
  }
  const layouts: DataGridLayout[] = []
  const { screen, grid } = await renderOrders({
    initialState: { advancedFilter },
    onLayoutChange: (layout) => layouts.push(layout),
  })
  await expect
    .poll(() => firstColumnValues(grid))
    .toEqual(["Red Lamp", "Blue Desk"])
  await userEvent.click(
    grid.getByRole("button", { name: "Quantity", exact: true })
  )
  await expect
    .poll(() => layouts.at(-1)?.advancedFilter)
    .toEqual(advancedFilter)
  await screen.unmount()

  const restored: DataGridLayout[] = []
  const gone = { ...price, columnId: "gone" }
  const next = await renderOrders({
    initialLayout: {
      advancedFilter: { ...advancedFilter, children: [quantity, gone] },
    },
    onLayoutChange: (layout) => restored.push(layout),
  })
  await expect.poll(() => firstColumnValues(next.grid)).toEqual(["Red Lamp"])
  await userEvent.click(
    next.grid.getByRole("button", { name: "Quantity", exact: true })
  )
  await expect
    .poll(() => restored.at(-1)?.advancedFilter)
    .toEqual({ ...advancedFilter, children: [quantity] })
})
