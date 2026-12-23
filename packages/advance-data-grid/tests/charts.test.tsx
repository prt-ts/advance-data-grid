import "./host-theme.css"

import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  useDataGrid,
  type CellSelectionState,
  type DataGridColumnDef,
  type DataGridOptions,
} from "@prt-ts/advance-data-grid"
import {
  DataGridChart,
  getCellRangeChartData,
  type CellRangeChartData,
  type CellRangeChartOptions,
  type DataGridChartProps,
} from "@prt-ts/advance-data-grid/charts"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  revenue: number
  cost: number
}

const sales: Sale[] = [
  { id: "s1", region: "North", revenue: 1200, cost: 700 },
  { id: "s2", region: "South", revenue: 900, cost: 400 },
  { id: "s3", region: "East", revenue: 1500, cost: 1100 },
  { id: "s4", region: "West", revenue: 600, cost: 300 },
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", size: 90 },
  {
    accessorKey: "revenue",
    header: "Revenue",
    dataType: "currency",
    size: 110,
  },
  { accessorKey: "cost", header: "Cost", dataType: "currency", size: 110 },
]

const range = (
  anchorRowId: string,
  anchorColumnId: string,
  focusRowId: string,
  focusColumnId: string
): CellSelectionState => [
  { anchorRowId, anchorColumnId, focusRowId, focusColumnId },
]

function ChartedGrid({
  selection = [],
  options,
  chart,
}: {
  selection?: CellSelectionState
  options?: Partial<DataGridOptions<Sale>>
  chart?: Omit<DataGridChartProps<Sale>, "grid">
}) {
  const grid = useDataGrid<Sale>({
    data: sales,
    columns,
    getRowId: (sale) => sale.id,
    initialState: { cellSelection: selection },
    ...options,
  })
  return (
    <div style={{ width: 400 }}>
      <DataGridRoot grid={grid} aria-label="Sales" style={{ height: 200 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <DataGridChart grid={grid} style={{ height: 260 }} {...chart} />
    </div>
  )
}

const chartElement = () =>
  page.getByRole("figure", { name: "Chart of the selected cells" })

const colorOf = (token: string) => {
  const probe = document.createElement("span")
  probe.style.color = `var(${token})`
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

const categoryLabels = () =>
  [
    ...chartElement()
      .element()
      .querySelectorAll(".recharts-xAxis-tick-labels text"),
  ].map((tick) => tick.textContent)

// the legend's names; a lingering tooltip repeats them elsewhere in the chart
const legendLabels = () =>
  [
    ...(chartElement().element().querySelector(".recharts-legend-wrapper")
      ?.firstElementChild?.children ?? []),
  ].map((item) => item.textContent)

const fills = (selector: string) =>
  [...chartElement().element().querySelectorAll(selector)].map(
    (element) => getComputedStyle(element).fill
  )

test("charts the selected Cell Range as bars, one series per number column, coloured from the chart tokens", async () => {
  await render(<ChartedGrid selection={range("s1", "region", "s3", "cost")} />)

  await expect.poll(categoryLabels).toEqual(["North", "South", "East"])
  await expect.poll(legendLabels).toEqual(["Revenue", "Cost"])
  await expect
    .poll(() => fills(".recharts-bar-rectangle path"))
    .toEqual([
      ...Array(3).fill(colorOf("--chart-1")),
      ...Array(3).fill(colorOf("--chart-2")),
    ])
})

test("the chart type switch draws line, area, pie and scatter charts and tells the consumer", async () => {
  const chosen: string[] = []
  await render(
    <ChartedGrid
      selection={range("s1", "region", "s3", "cost")}
      chart={{ onTypeChange: (type) => chosen.push(type) }}
    />
  )
  const chart = chartElement()
  const types = chart.getByRole("group", { name: "Chart type" })
  await expect
    .element(types.getByRole("button", { name: "Bar" }))
    .toHaveAttribute("aria-pressed", "true")

  await types.getByRole("button", { name: "Line" }).click()
  await expect
    .element(types.getByRole("button", { name: "Line" }))
    .toHaveAttribute("aria-pressed", "true")
  await expect
    .poll(() =>
      [...chart.element().querySelectorAll("path.recharts-line-curve")].map(
        (line) => getComputedStyle(line).stroke
      )
    )
    .toEqual([colorOf("--chart-1"), colorOf("--chart-2")])

  await types.getByRole("button", { name: "Area" }).click()
  await expect
    .poll(() => fills("path.recharts-area-area"))
    .toEqual([colorOf("--chart-1"), colorOf("--chart-2")])

  await types.getByRole("button", { name: "Pie" }).click()
  await expect
    .poll(() => fills("path.recharts-sector"))
    .toEqual([colorOf("--chart-1"), colorOf("--chart-2"), colorOf("--chart-3")])
  await expect.element(chart.getByText("North")).toBeVisible()

  await types.getByRole("button", { name: "Scatter" }).click()
  await expect
    .poll(
      () => chart.element().querySelectorAll(".recharts-scatter-symbol").length
    )
    .toBe(3)
  expect(chosen).toEqual(["line", "area", "pie", "scatter"])
})

test("the chart follows the selection and asks for numbers when there are none", async () => {
  await render(<ChartedGrid />)
  const chart = chartElement()
  await expect
    .element(chart.getByText("Select cells with numbers to chart them"))
    .toBeVisible()

  const grid = page.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "North" }).click()
  await grid.getByRole("gridcell", { name: "South" }).click({
    modifiers: ["Shift"],
  })
  await expect
    .element(chart.getByText("Select cells with numbers to chart them"))
    .toBeVisible()

  await grid.getByRole("gridcell", { name: "$400.00" }).click({
    modifiers: ["Shift"],
  })
  await expect.poll(categoryLabels).toEqual(["North", "South"])
  await expect.poll(() => fills(".recharts-bar-rectangle path").length).toBe(4)
})

test("hovering a point shows each series' value as the Grid formats it", async () => {
  await render(<ChartedGrid selection={range("s1", "region", "s2", "cost")} />)
  const chart = chartElement()
  await expect.poll(() => fills(".recharts-bar-rectangle path").length).toBe(4)
  const firstBar = chart
    .element()
    .querySelector(".recharts-bar-rectangle path")!
  await userEvent.hover(page.elementLocator(firstBar))

  const tooltip = chart.element().querySelector(".recharts-tooltip-wrapper")!
  await expect
    .poll(() => tooltip.textContent)
    .toBe("NorthRevenue$1,200.00Cost$700.00")
})

function ChartData({
  selection,
  options,
  onData,
}: {
  selection: CellSelectionState
  options?: CellRangeChartOptions
  onData: (data: CellRangeChartData<Sale> | undefined) => void
}) {
  const grid = useDataGrid<Sale>({
    data: sales,
    columns,
    getRowId: (sale) => sale.id,
    initialState: { cellSelection: selection },
  })
  onData(getCellRangeChartData(grid, options))
  return null
}

const summarize = (data: CellRangeChartData<Sale> | undefined) =>
  data && {
    category: data.category?.label,
    series: data.series.map((series) => series.label),
    points: data.points.map((point) => [
      point.row.id,
      point.category,
      ...point.values,
      ...point.formattedValues,
    ]),
    rowCount: data.rowCount,
  }

test("getCellRangeChartData gives the consumer the category, series and points of several Cell Ranges", async () => {
  let data: CellRangeChartData<Sale> | undefined
  await render(
    <ChartData
      selection={[
        ...range("s1", "region", "s2", "region"),
        ...range("s2", "cost", "s3", "cost"),
      ]}
      onData={(next) => (data = next)}
    />
  )

  expect(summarize(data)).toEqual({
    category: "Region",
    series: ["Cost"],
    points: [
      ["s1", "North", null, ""],
      ["s2", "South", 400, "$400.00"],
      ["s3", "East", 1100, "$1,100.00"],
    ],
    rowCount: 3,
  })
  expect(data?.series[0]?.format(1234.5)).toBe("$1,234.50")
})

test("the consumer can pick the category column, chart against row numbers, and cap the points", async () => {
  const selection = range("s1", "revenue", "s4", "cost")
  let data: CellRangeChartData<Sale> | undefined
  const screen = await render(
    <ChartData selection={selection} onData={(next) => (data = next)} />
  )
  expect(summarize(data)).toMatchObject({
    category: undefined,
    series: ["Revenue", "Cost"],
    points: [
      ["s1", "1", 1200, 700, "$1,200.00", "$700.00"],
      ["s2", "2", 900, 400, "$900.00", "$400.00"],
      ["s3", "3", 1500, 1100, "$1,500.00", "$1,100.00"],
      ["s4", "4", 600, 300, "$600.00", "$300.00"],
    ],
  })

  await screen.rerender(
    <ChartData
      selection={selection}
      options={{ categoryColumnId: "region", maxPoints: 2 }}
      onData={(next) => (data = next)}
    />
  )
  expect(summarize(data)).toEqual({
    category: "Region",
    series: ["Revenue", "Cost"],
    points: [
      ["s1", "North", 1200, 700, "$1,200.00", "$700.00"],
      ["s2", "South", 900, 400, "$900.00", "$400.00"],
    ],
    rowCount: 4,
  })
})

test("the chart notes when it shows only the first rows", async () => {
  await render(
    <ChartedGrid
      selection={range("s1", "region", "s4", "cost")}
      chart={{ maxPoints: 3 }}
    />
  )
  await expect
    .element(chartElement().getByText("Showing the first 3 of 4 rows"))
    .toBeVisible()
})

test("a chart given Cell Ranges keeps charting them when the selection moves", async () => {
  await render(
    <ChartedGrid
      chart={{ cellSelection: range("s3", "region", "s4", "revenue") }}
    />
  )
  await expect.poll(categoryLabels).toEqual(["East", "West"])

  const grid = page.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "North" }).click()
  await grid.getByRole("gridcell", { name: "$900.00" }).click({
    modifiers: ["Shift"],
  })
  await expect
    .poll(
      () =>
        page
          .getByRole("grid", { name: "Sales" })
          .element()
          .querySelectorAll('[aria-selected="true"]').length
    )
    .toBe(4)
  expect(categoryLabels()).toEqual(["East", "West"])
})

test("right-to-left grids draw the first category on the right", async () => {
  await render(
    <ChartedGrid
      selection={range("s1", "region", "s2", "revenue")}
      options={{ direction: "rtl" }}
    />
  )
  await expect.poll(categoryLabels).toEqual(["North", "South"])
  const [north, south] = [
    ...chartElement()
      .element()
      .querySelectorAll(".recharts-xAxis-tick-labels text"),
  ].map((tick) => tick.getBoundingClientRect().left)
  expect(north).toBeGreaterThan(south!)
})

test("chart text comes from the grid's text table", async () => {
  await render(
    <ChartedGrid
      options={{
        text: { chart: "Diagramm", chartEmpty: "Zellen mit Zahlen auswählen" },
      }}
    />
  )
  await expect
    .element(
      page
        .getByRole("figure", { name: "Diagramm" })
        .getByText("Zellen mit Zahlen auswählen")
    )
    .toBeVisible()
})

test("with the chart add-on, the cell menu charts the selected Cell Range", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      chart={DataGridChart}
      style={{ height: 200, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "North", exact: true }).click()
  await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}")
  await grid
    .getByRole("gridcell", { name: "South", exact: true })
    .click({ button: "right" })
  await page.getByRole("menuitem", { name: "Chart range" }).click()

  const chart = page.getByRole("figure", {
    name: "Chart of the selected cells",
  })
  await expect.element(chart).toBeVisible()
  await expect
    .poll(() =>
      [
        ...chart.element().querySelectorAll(".recharts-xAxis-tick-labels text"),
      ].map((label) => label.textContent)
    )
    .toEqual(["North", "South"])

  await page.getByRole("button", { name: "Close chart" }).click()
  await expect.element(chart).not.toBeInTheDocument()
})
