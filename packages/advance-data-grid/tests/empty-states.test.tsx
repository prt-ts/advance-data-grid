import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  functionalUpdate,
  type ColumnFiltersState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

const liveRegion = () =>
  page.elementLocator(
    document.querySelector(
      '[data-slot="data-grid-status"][aria-live="polite"]'
    ) ?? document.body
  )

import "./host-theme.css"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3 },
  { id: "b", product: "Blue Chair", quantity: 1 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

test("a grid with no rows says so", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={[]}
      columns={columns}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect
    .element(grid.getByRole("gridcell", { name: "No rows" }))
    .toBeVisible()
  await expect.element(liveRegion()).toHaveTextContent("No rows")
  expect(grid.getByRole("button", { name: "Clear filters" }).query()).toBeNull()
})

function FilteredGrid({
  onColumnFiltersChange,
  emptyState,
}: {
  onColumnFiltersChange: (filters: ColumnFiltersState) => void
  emptyState?: Parameters<typeof DataGrid<Order>>[0]["emptyState"]
}) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([
    { id: "product", value: "sofa" },
  ])
  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      state={{ columnFilters }}
      onColumnFiltersChange={(updater) => {
        const next = functionalUpdate(updater, columnFilters)
        onColumnFiltersChange(next)
        setColumnFilters(next)
      }}
      emptyState={emptyState}
      style={{ height: 300, width: 600 }}
    />
  )
}

test("when filters hide every row, the grid says so and offers to clear them", async () => {
  const onColumnFiltersChange = vi.fn()
  const screen = await render(
    <FilteredGrid onColumnFiltersChange={onColumnFiltersChange} />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect
    .element(grid.getByText("No rows match the filters"))
    .toBeVisible()
  await expect
    .element(liveRegion())
    .toHaveTextContent("No rows match the filters")
  await grid.getByRole("button", { name: "Clear filters" }).click()

  expect(onColumnFiltersChange).toHaveBeenLastCalledWith([])
  await expect
    .element(grid.getByRole("gridcell", { name: "Red Lamp" }))
    .toBeVisible()
  expect(grid.getByText("No rows match the filters").query()).toBeNull()
})

test("the empty messages can be replaced", async () => {
  const onColumnFiltersChange = vi.fn()
  const screen = await render(
    <FilteredGrid
      onColumnFiltersChange={onColumnFiltersChange}
      emptyState={({ reason, clearFilters }) =>
        reason === "no-matches" ? (
          <button type="button" onClick={clearFilters}>
            Nothing matches. Show all orders
          </button>
        ) : (
          "No orders yet"
        )
      }
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await grid
    .getByRole("button", { name: "Nothing matches. Show all orders" })
    .click()
  expect(onColumnFiltersChange).toHaveBeenLastCalledWith([])
  await expect
    .element(grid.getByRole("gridcell", { name: "Blue Chair" }))
    .toBeVisible()

  await screen.rerender(
    <DataGrid
      aria-label="Orders"
      data={[]}
      columns={columns}
      emptyState={({ reason }) =>
        reason === "no-rows" ? "No orders yet" : "No matches"
      }
    />
  )
  await expect.element(grid.getByText("No orders yet")).toBeVisible()
})
