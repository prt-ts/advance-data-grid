import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type DataGridLayout,
} from "@prt-ts/advance-data-grid"
import {
  functionalUpdate,
  useDataGrid,
  type PivotState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  product: string
  units: number
}

const sales: Sale[] = [
  { id: "1", region: "North", product: "Lamp", units: 3 },
  { id: "2", region: "South", product: "Chair", units: 5 },
  { id: "3", region: "North", product: "Chair", units: 2 },
  { id: "4", region: "North", product: "Lamp", units: 7 },
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

const box = { height: 400, width: 1200 }

type Screen = Awaited<ReturnType<typeof render>>

function headerTexts(screen: Screen, rowIndex: number) {
  return screen
    .getByRole("columnheader")
    .elements()
    .filter(
      (header) =>
        header.closest("[role=row]")?.getAttribute("aria-rowindex") ===
          String(rowIndex) && header.getAttribute("aria-hidden") !== "true"
    )
    .map((header) => header.textContent)
}

function rowTexts(screen: Screen) {
  return screen
    .getByRole("row")
    .elements()
    .filter((row) => row.querySelector("[role=gridcell]"))
    .map((row) =>
      [...row.querySelectorAll("[role=gridcell]")].map(
        (cell) => cell.textContent
      )
    )
}

test("Pivot Mode turns the pivot column's values into Column Groups of value columns", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      initialState={{
        grouping: ["region"],
        pivot: { enabled: true, columns: ["product"], values: ["units"] },
      }}
      style={box}
    />
  )

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Chair", "Lamp", "Total"])
  expect(headerTexts(screen, 2)).toEqual([
    "Region",
    "Sum of Units",
    "Sum of Units",
    "Sum of Units",
  ])
  expect(rowTexts(screen)).toEqual([
    ["North (3)", "2", "10", "12"],
    ["South (1)", "5", "", "5"],
    ["Total", "7", "10", "17"],
  ])
})

interface Order {
  id: string
  region: string
  year: number
  quarter: string
  amount: number
}

const orders: Order[] = [
  { id: "1", region: "North", year: 2025, quarter: "Q2", amount: 10 },
  { id: "2", region: "North", year: 2025, quarter: "Q1", amount: 20 },
  { id: "3", region: "South", year: 2026, quarter: "Q1", amount: 30 },
  { id: "4", region: "North", year: 2026, quarter: "Q1", amount: 50 },
  { id: "5", region: "South", year: 2025, quarter: "Q1", amount: 40 },
]

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "region", header: "Region" },
  {
    accessorKey: "year",
    header: "Year",
    dataType: "number",
    formatOptions: { useGrouping: false },
  },
  { accessorKey: "quarter", header: "Quarter" },
  { accessorKey: "amount", header: "Amount", dataType: "currency" },
]

test("several pivot and value columns nest Column Groups, and with no row groups one total row shows", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      initialState={{
        columnAggregation: { amount: "mean" },
        pivot: {
          enabled: true,
          columns: ["year", "quarter"],
          values: ["amount", "region"],
        },
      }}
      style={box}
    />
  )

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["2025", "2026", "Total"])
  expect(headerTexts(screen, 2)).toEqual(["Q1", "Q2", "Q1"])
  expect(headerTexts(screen, 3)).toEqual([
    "Average of Amount",
    "Count of Region",
    "Average of Amount",
    "Count of Region",
    "Average of Amount",
    "Count of Region",
    "Average of Amount",
    "Count of Region",
  ])
  expect(rowTexts(screen)).toEqual([
    ["$30.00", "2", "$10.00", "1", "$40.00", "2", "$30.00", "5"],
  ])
})

test("pivot state is controlled from outside, changed through the Grid and saved with the layout", async () => {
  const received: PivotState[] = []
  const layouts: DataGridLayout[] = []
  function Host() {
    const [pivot, setPivot] = useState<PivotState>({
      enabled: false,
      columns: [],
      values: ["units"],
    })
    const grid = useDataGrid({
      data: sales,
      columns,
      getRowId: (sale) => sale.id,
      state: { pivot },
      initialState: { grouping: ["region"] },
      onPivotChange: (updater) => {
        const next = functionalUpdate(updater, pivot)
        received.push(next)
        setPivot(next)
      },
      onLayoutChange: (layout) => layouts.push(layout),
    })
    return (
      <>
        <button onClick={() => grid.togglePivotMode()}>Pivot Mode</button>
        <button onClick={() => grid.getColumn("product")?.togglePivoted()}>
          Pivot by product
        </button>
        <DataGridRoot grid={grid} aria-label="Sales" style={box}>
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<Host />)

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Region", "Product", "Units"])

  await userEvent.click(screen.getByRole("button", { name: "Pivot Mode" }))
  await userEvent.click(
    screen.getByRole("button", { name: "Pivot by product" })
  )

  expect(received.at(-1)).toEqual({
    enabled: true,
    columns: ["product"],
    values: ["units"],
  })
  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Chair", "Lamp", "Total"])
  expect(layouts.at(-1)?.pivot).toEqual(received.at(-1))

  await userEvent.click(screen.getByRole("button", { name: "Pivot Mode" }))
  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Region", "Product", "Units"])
})

test("a saved layout restores Pivot Mode and drops columns that no longer exist", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      initialLayout={{
        grouping: ["region"],
        pivot: {
          enabled: true,
          columns: ["product", "colour"],
          values: ["units", "weight"],
        },
      }}
      style={box}
    />
  )

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Chair", "Lamp", "Total"])
  expect(rowTexts(screen)[0]).toEqual(["North (3)", "2", "10", "12"])
})

test("with many pivot columns only the ones in view are drawn", async () => {
  const many = Array.from({ length: 2000 }, (_, i) => ({
    id: String(i),
    region: i % 2 ? "North" : "South",
    product: `P${String(i % 1000).padStart(4, "0")}`,
    units: 1,
  }))
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={many}
      columns={columns}
      getRowId={(sale) => sale.id}
      initialState={{
        grouping: ["region"],
        pivot: { enabled: true, columns: ["product"], values: ["units"] },
      }}
      style={{ height: 300, width: 800 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Sales" })

  await expect.element(grid).toHaveAttribute("aria-colcount", "1002")
  await expect.poll(() => headerTexts(screen, 1)).toContain("P0000")
  expect(grid.getByRole("columnheader").elements().length).toBeLessThan(40)

  grid.element().scrollLeft = 150 * 600
  await expect.poll(() => headerTexts(screen, 1)).toContain("P0600")
  expect(headerTexts(screen, 1)).not.toContain("P0000")
  expect(grid.getByRole("columnheader").elements().length).toBeLessThan(40)
})
