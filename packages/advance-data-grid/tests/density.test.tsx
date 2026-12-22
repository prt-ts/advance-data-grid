import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type DataGridDensity,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import type { Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp" },
  { id: "b", product: "Quiet Chair" },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
]

const heightOf = (locator: Locator) =>
  locator.element().getBoundingClientRect().height
const paddingOf = (locator: Locator) =>
  getComputedStyle(locator.element()).paddingInlineStart

test.each<[DataGridDensity | undefined, number, number, string]>([
  ["compact", 28, 32, "8px"],
  [undefined, 36, 40, "12px"],
  ["normal", 36, 40, "12px"],
  ["comfortable", 48, 52, "16px"],
])(
  "density %s sets row height %i, header height %i and cell padding %s",
  async (density, rowHeight, headerHeight, padding) => {
    const screen = await render(
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        density={density}
        style={{ height: 300, width: 600 }}
      />
    )
    const header = screen.getByRole("columnheader", { name: "Product" })
    const row = screen.getByRole("row", { name: /Quiet Chair/ })
    const cell = screen.getByRole("gridcell", { name: "Quiet Chair" })
    await expect.element(row).toBeVisible()

    expect(heightOf(row)).toBe(rowHeight)
    expect(heightOf(header)).toBe(headerHeight)
    expect(paddingOf(cell)).toBe(padding)
    expect(paddingOf(header)).toBe(padding)
    await expect
      .element(screen.getByRole("row", { name: /Red Lamp/ }))
      .toHaveStyle({ transform: `translateY(${headerHeight}px)` })
  }
)

function DensityPicker({ density }: { density: DataGridDensity }) {
  const grid = useDataGrid({
    data: orders,
    columns,
    getRowId: (order) => order.id,
    density,
  })
  return (
    <DataGridRoot grid={grid} aria-label="Orders" style={{ height: 300 }}>
      <DataGridHeader />
      <DataGridBody />
    </DataGridRoot>
  )
}

test("a grid built from the building blocks follows a density change", async () => {
  const screen = await render(<DensityPicker density="normal" />)
  const row = screen.getByRole("row", { name: /Quiet Chair/ })
  await expect.element(row).toBeVisible()
  expect(heightOf(row)).toBe(36)

  await screen.rerender(<DensityPicker density="compact" />)
  await expect.poll(() => heightOf(row)).toBe(28)
  expect(paddingOf(screen.getByRole("gridcell", { name: "Quiet Chair" }))).toBe(
    "8px"
  )
})

test("explicit row and header heights override the density", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      density="compact"
      rowHeight={50}
      headerHeight={60}
      style={{ height: 300, width: 600 }}
    />
  )
  const row = screen.getByRole("row", { name: /Quiet Chair/ })
  await expect.element(row).toBeVisible()
  expect(heightOf(row)).toBe(50)
  expect(heightOf(screen.getByRole("columnheader", { name: "Product" }))).toBe(
    60
  )
})

test("with measured row heights the density sets each row's minimum height", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      density="comfortable"
      rowHeight="auto"
      style={{ height: 300, width: 600 }}
    />
  )
  const row = screen.getByRole("row", { name: /Quiet Chair/ })
  await expect.element(row).toBeVisible()
  expect(heightOf(row)).toBe(48)
  await expect
    .element(screen.getByRole("row", { name: /Red Lamp/ }))
    .toHaveStyle({ transform: "translateY(52px)" })
})
