import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type SortingState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { render } from "vitest-browser-react"
import type { Locator } from "vitest/browser"

interface Order {
  id: string
  product: string
  region: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Lamp", region: "North", quantity: 3 },
  { id: "b", product: "Chair", region: "South", quantity: 12 },
  { id: "c", product: "Desk", region: "North", quantity: 7 },
  { id: "d", product: "Bench", region: "South", quantity: 3 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "region", header: "Region" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

// First-column text of each body row, in aria-rowindex order.
function firstColumn(grid: Locator) {
  return grid
    .getByRole("row")
    .elements()
    .filter((row) => row.querySelector('[role="gridcell"]'))
    .sort(
      (a, b) =>
        Number(a.getAttribute("aria-rowindex")) -
        Number(b.getAttribute("aria-rowindex"))
    )
    .map((row) => row.querySelector('[role="gridcell"]')?.textContent)
}

test("clicking a header sorts ascending, then descending, then not at all", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const quantity = grid.getByRole("button", { name: "Quantity" })

  await quantity.click()
  await expect
    .poll(() => firstColumn(grid))
    .toEqual(["Lamp", "Bench", "Desk", "Chair"])
  await quantity.click()
  await expect
    .poll(() => firstColumn(grid))
    .toEqual(["Chair", "Desk", "Lamp", "Bench"])
  await quantity.click()
  await expect
    .poll(() => firstColumn(grid))
    .toEqual(["Lamp", "Chair", "Desk", "Bench"])
})

// Direction drawn by the header's sort arrow.
function sortIndicator(header: Locator) {
  return (
    header
      .element()
      .querySelector('[data-slot="data-grid-sort-indicator"]')
      ?.getAttribute("data-direction") ?? undefined
  )
}

function renderOrders() {
  return render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 600 }}
    />
  )
}

test("shift-click adds columns to the sort, and headers show direction and order", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })
  const region = grid.getByRole("columnheader", { name: "Region" })
  const quantity = grid.getByRole("columnheader", { name: "Quantity" })

  await region.getByRole("button", { name: "Region", exact: true }).click()
  await expect.element(region).toHaveAttribute("aria-sort", "ascending")
  expect(region.element().textContent).toBe("Region")
  expect(sortIndicator(region)).toBe("asc")
  await expect.element(quantity).not.toHaveAttribute("aria-sort")

  await quantity
    .getByRole("button", { name: "Quantity", exact: true })
    .click({ modifiers: ["Shift"] })
  expect(firstColumn(grid)).toEqual(["Lamp", "Desk", "Bench", "Chair"])
  await expect.element(region).toHaveTextContent("Region1")
  await expect.element(quantity).toHaveTextContent("Quantity2")
  await expect.element(quantity).toHaveAttribute("aria-sort", "ascending")
  await expect.element(region).toHaveAccessibleDescription("Sort order 1 of 2")
  await expect
    .element(quantity)
    .toHaveAccessibleDescription("Sort order 2 of 2")

  await quantity
    .getByRole("button", { name: "Quantity", exact: true })
    .click({ modifiers: ["Shift"] })
  await expect.element(quantity).toHaveAttribute("aria-sort", "descending")
  expect(sortIndicator(quantity)).toBe("desc")
  expect(firstColumn(grid)).toEqual(["Desk", "Lamp", "Chair", "Bench"])

  await region.getByRole("button", { name: "Region", exact: true }).click()
  await expect.element(region).toHaveAttribute("aria-sort", "descending")
  await expect.element(region).not.toHaveAccessibleDescription()
  await expect.element(quantity).not.toHaveAttribute("aria-sort")
  expect(sortIndicator(quantity)).toBeUndefined()
})

test("the consumer controls the sort state and receives each change", async () => {
  const received: SortingState[] = []
  function ControlledOrders() {
    const [sorting, setSorting] = useState<SortingState>([
      { id: "quantity", desc: true },
    ])
    return (
      <>
        <button type="button" onClick={() => setSorting([])}>
          Clear sort
        </button>
        <DataGrid
          aria-label="Orders"
          data={orders}
          columns={columns}
          getRowId={(order) => order.id}
          style={{ height: 300, width: 600 }}
          state={{ sorting }}
          onSortingChange={(updater) => {
            const next = functionalUpdate(updater, sorting)
            received.push(next)
            setSorting(next)
          }}
        />
      </>
    )
  }
  const screen = await render(<ControlledOrders />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  const quantity = grid.getByRole("columnheader", { name: "Quantity" })

  await expect.element(quantity).toHaveAttribute("aria-sort", "descending")
  expect(firstColumn(grid)).toEqual(["Chair", "Desk", "Lamp", "Bench"])

  await grid.getByRole("button", { name: "Product" }).click()
  expect(received).toEqual([[{ id: "product", desc: false }]])
  await expect.element(quantity).not.toHaveAttribute("aria-sort")
  expect(firstColumn(grid)).toEqual(["Bench", "Chair", "Desk", "Lamp"])

  await screen.getByRole("button", { name: "Clear sort" }).click()
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .not.toHaveAttribute("aria-sort")
  expect(firstColumn(grid)).toEqual(["Lamp", "Chair", "Desk", "Bench"])
})

test("a grid whose sort state is held outside ignores clicks the consumer rejects", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 600 }}
      state={{ sorting: [] }}
      onSortingChange={() => {}}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await grid.getByRole("button", { name: "Quantity" }).click()
  await expect
    .element(grid.getByRole("columnheader", { name: "Quantity" }))
    .not.toHaveAttribute("aria-sort")
  expect(firstColumn(grid)).toEqual(["Lamp", "Chair", "Desk", "Bench"])
})

test("sorting can be turned off for one column or for the whole grid", async () => {
  const screen = await render(
    <>
      <DataGrid
        aria-label="Column off"
        data={orders}
        columns={[
          ...columns.slice(0, 2),
          { ...columns[2]!, enableSorting: false },
        ]}
        getRowId={(order) => order.id}
        style={{ height: 300, width: 600 }}
      />
      <DataGrid
        aria-label="Grid off"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        enableSorting={false}
        style={{ height: 300, width: 600 }}
      />
    </>
  )
  const columnOff = screen.getByRole("grid", { name: "Column off" })
  const gridOff = screen.getByRole("grid", { name: "Grid off" })

  await expect
    .element(columnOff.getByRole("button", { name: "Product" }))
    .toBeVisible()
  await columnOff.getByRole("columnheader", { name: "Quantity" }).click()
  expect(columnOff.getByRole("button", { name: "Quantity" }).query()).toBeNull()
  await expect
    .element(columnOff.getByRole("columnheader", { name: "Quantity" }))
    .not.toHaveAttribute("aria-sort")
  expect(firstColumn(columnOff)).toEqual(["Lamp", "Chair", "Desk", "Bench"])

  await gridOff.getByRole("columnheader", { name: "Product" }).click()
  expect(
    gridOff.getByRole("button", { name: "Product", exact: true }).query()
  ).toBeNull()
  expect(firstColumn(gridOff)).toEqual(["Lamp", "Chair", "Desk", "Bench"])
})
