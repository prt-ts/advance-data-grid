import {
  DataGrid,
  Sparkline,
  sparklineCell,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  createDataGridColumnHelper,
  summarizeSparkline,
  useDataGrid,
} from "@prt-ts/advance-data-grid/headless"
import { expect, inject, test } from "vitest"
import { render, renderHook } from "vitest-browser-react"

interface Stock {
  id: string
  symbol: string
  prices: number[]
}

const stocks: Stock[] = [
  { id: "a", symbol: "ACME", prices: [0, 5, 10] },
  { id: "b", symbol: "GLOBEX", prices: [8, 2, 4, 6] },
]

const renderTrendGrid = (column: DataGridColumnDef<Stock>) =>
  render(
    <DataGrid
      aria-label="Stocks"
      data={stocks}
      columns={[{ accessorKey: "symbol", header: "Symbol" }, column]}
      getRowId={(stock) => stock.id}
      locale="en-US"
      style={{ height: 300, width: 600 }}
    />
  )

const box = (element: Element) => element.getBoundingClientRect()

test("a line sparkline draws the series across the cell and names it with a summary", async () => {
  const screen = await renderTrendGrid({
    accessorKey: "prices",
    header: "Trend",
    size: 200,
    dataType: "sparkline",
    cell: sparklineCell({ type: "line" }),
  })

  const chart = screen.getByRole("img", {
    name: "Trend of 3 values from 0 to 10, low 0, high 10",
  })
  await expect.element(chart).toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: /Trend of 3 values/ }))
    .toBeVisible()

  const svg = box(chart.element())
  const line = box(chart.element().querySelector("path")!)
  expect(line.width).toBeGreaterThan(svg.width * 0.9)
  expect(line.height).toBeGreaterThan(svg.height * 0.8)
})

test("a bar sparkline draws one bar per value, sized by the value", async () => {
  const screen = await renderTrendGrid({
    accessorKey: "prices",
    header: "Trend",
    size: 200,
    dataType: "sparkline",
    cell: sparklineCell({ type: "bar", height: 24 }),
  })

  const chart = screen.getByRole("img", {
    name: "Trend of 4 values from 8 to 6, low 2, high 8",
  })
  await expect.element(chart).toBeVisible()
  const heights = [...chart.element().querySelectorAll("rect")].map(
    (bar) => box(bar).height
  )
  expect(heights).toHaveLength(4)
  expect(heights[0]).toBeCloseTo(24, 0)
  expect(heights[1]).toBeCloseTo(6, 0)
  expect(heights[2]).toBeCloseTo(12, 0)
  expect(heights[3]).toBeCloseTo(18, 0)
})

test("an area sparkline fills the space under the series", async () => {
  const screen = await renderTrendGrid({
    accessorKey: "prices",
    header: "Trend",
    size: 200,
    dataType: "sparkline",
    cell: sparklineCell({ type: "area" }),
  })

  const chart = screen.getByRole("img", { name: /Trend of 3 values/ })
  await expect.element(chart).toBeVisible()
  const filled = [...chart.element().querySelectorAll("path")].find(
    (path) => path.getAttribute("fill") !== "none"
  )
  expect(filled).toBeDefined()
  const svg = box(chart.element())
  const area = box(filled!)
  expect(area.bottom).toBeCloseTo(svg.bottom, 0)
  expect(area.width).toBeGreaterThan(svg.width * 0.9)
})

test("the consumer receives the sparkline summary as the cell's formatted value", async () => {
  const helper = createDataGridColumnHelper<Stock>()
  const { result } = await renderHook(() =>
    useDataGrid({
      data: stocks,
      columns: helper.columns([
        helper.accessor("prices", {
          header: "Trend",
          dataType: "sparkline",
          formatOptions: { style: "currency", currency: "EUR" },
          cell: sparklineCell(),
        }),
      ]),
      getRowId: (stock) => stock.id,
      locale: "de-DE",
    })
  )

  const [, globex] = result.current.getRowModel().rows
  expect(
    globex?.getAllCells()[0]?.getFormattedValue().replace(/\s/g, " ")
  ).toBe("Trend of 4 values from 8,00 € to 6,00 €, low 2,00 €, high 8,00 €")
  expect(summarizeSparkline([], {})).toBe("No trend values")
})

test("a standalone sparkline skips gaps and takes a custom label", async () => {
  const screen = await render(
    <div style={{ width: 120 }}>
      <Sparkline values={[1, null, 3, 4]} label="Weekly visits" />
      <Sparkline values={[1, null, 3, 4]} type="bar" />
    </div>
  )

  const line = screen.getByRole("img", { name: "Weekly visits" })
  await expect.element(line).toBeVisible()
  expect(line.element().querySelector("path")?.getAttribute("d")).toMatch(
    /^M[^M]+M[^M]+$/
  )
  const bars = screen.getByRole("img", {
    name: "Trend of 3 values from 1 to 4, low 1, high 4",
  })
  expect(bars.element().querySelectorAll("rect")).toHaveLength(3)
})

const longSeries = Array.from({ length: 30 }, (_, index) => index % 7)

test("sparklines in 100k rows draw only the on-screen rows and keep up with scrolling", async () => {
  const rows = Array.from({ length: 100_000 }, (_, index) => ({
    id: String(index + 1),
    symbol: `S${index + 1}`,
    prices: [...longSeries, index + 1],
  }))
  const screen = await render(
    <DataGrid
      aria-label="Many trends"
      data={rows}
      columns={[
        { accessorKey: "symbol", header: "Symbol" },
        {
          accessorKey: "prices",
          header: "Trend",
          size: 200,
          dataType: "sparkline",
          cell: sparklineCell({ type: "area" }),
        },
      ]}
      getRowId={(row) => row.id}
      locale="en-US"
      style={{ height: 400, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Many trends" })
  await expect
    .element(grid.getByRole("img", { name: /from 0 to 1,/ }))
    .toBeVisible()
  expect(grid.getByRole("img").elements().length).toBeLessThan(30)

  const scroller = grid.element() as HTMLElement
  const started = performance.now()
  for (let step = 1; step <= 20; step++) {
    scroller.scrollTop = (scroller.scrollHeight / 20) * step
    await new Promise(requestAnimationFrame)
  }
  const perFrame = (performance.now() - started) / 20

  await expect
    .element(grid.getByRole("img", { name: /to 100,000,/ }))
    .toBeVisible()
  expect(grid.getByRole("img").elements().length).toBeLessThan(30)
  // CI runners are slower
  expect(perFrame).toBeLessThan(inject("ci") ? 150 : 50)
})

test("a sparkline column is not sortable unless the column opts in", async () => {
  const trend = {
    accessorKey: "prices",
    dataType: "sparkline",
    cell: sparklineCell({ type: "line" }),
  } satisfies DataGridColumnDef<Stock>
  const screen = await render(
    <DataGrid
      aria-label="Stocks"
      data={stocks}
      columns={[
        { accessorKey: "symbol", header: "Symbol" },
        { ...trend, header: "Trend" },
        { ...trend, id: "sortable", header: "Sortable", enableSorting: true },
      ]}
      getRowId={(stock) => stock.id}
      locale="en-US"
      style={{ height: 300, width: 800 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Stocks" })

  await expect
    .element(grid.getByRole("button", { name: "Symbol" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("button", { name: "Sortable" }))
    .toBeVisible()
  await grid.getByRole("columnheader", { name: "Trend" }).click()
  expect(grid.getByRole("button", { name: "Trend" }).query()).toBeNull()
  await expect
    .element(grid.getByRole("columnheader", { name: "Trend" }))
    .not.toHaveAttribute("aria-sort")
})
