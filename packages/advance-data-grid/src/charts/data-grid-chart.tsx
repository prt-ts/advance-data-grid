"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "recharts"

import {
  getCellRangeChartData,
  type CellRangeChartData,
  type CellRangeChartOptions,
  type DataGridChartType,
} from "@/charts/cell-range-chart-data"
import type { DataGridText } from "@/headless/grid-text"
import type { DataGridInstance } from "@/headless/features"
import {
  GridContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { Button } from "@/components/ui/button"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export const dataGridChartTypes: DataGridChartType[] = [
  "bar",
  "line",
  "area",
  "pie",
  "scatter",
]

const typeLabel: Record<DataGridChartType, keyof DataGridText> = {
  bar: "chartTypeBar",
  line: "chartTypeLine",
  area: "chartTypeArea",
  pie: "chartTypePie",
  scatter: "chartTypeScatter",
}

export interface DataGridChartProps<TData extends RowData = RowData>
  extends
    Omit<ComponentProps<"div">, "role" | "children">,
    CellRangeChartOptions {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Controlled chart type. */
  type?: DataGridChartType
  defaultType?: DataGridChartType
  onTypeChange?: (type: DataGridChartType) => void
  /** Chart types the user can switch between; one or none hides the switch. Default all. */
  types?: DataGridChartType[]
}

/** The shadcn chart token for the series or slice at `index`. */
export const chartColor = (index: number) => `var(--chart-${(index % 8) + 1})`

type ChartRow = Record<string, string | number | null>

function toChartRows(data: CellRangeChartData) {
  return data.points.map((point, p) => {
    const row: ChartRow = {
      category: point.category,
      slice: `p${p}`,
    }
    point.values.forEach((value, s) => {
      row[`v${s}`] = value
      row[`t${s}`] = point.formattedValues[s] ?? ""
    })
    return row
  })
}

function toChartConfig(data: CellRangeChartData, type: DataGridChartType) {
  const config: ChartConfig = {}
  data.series.forEach((series, s) => {
    config[`v${s}`] = { label: series.label, color: chartColor(s) }
  })
  if (type === "pie") {
    data.points.forEach((point, p) => {
      config[`p${p}`] = { label: point.category, color: chartColor(p) }
    })
  }
  return config
}

function renderChart(
  type: DataGridChartType,
  data: CellRangeChartData,
  rows: ChartRow[],
  rtl: boolean
) {
  const [first] = data.series
  const tooltip = (
    <ChartTooltip
      content={
        <ChartTooltipContent
          nameKey={type === "pie" ? "slice" : undefined}
          valueFormatter={(item) => {
            const key = String(item.dataKey ?? "")
            const payload = item.payload as ChartRow | undefined
            return payload?.[key.replace(/^v/, "t")] ?? String(item.value)
          }}
        />
      }
    />
  )
  const legend = (
    <ChartLegend
      content={
        <ChartLegendContent nameKey={type === "pie" ? "slice" : undefined} />
      }
    />
  )
  if (type === "pie") {
    return (
      <PieChart>
        {tooltip}
        {legend}
        <Pie
          data={rows
            .map((row, p): ChartRow => ({ ...row, fill: chartColor(p) }))
            .filter((row) => typeof row.v0 === "number" && row.v0 > 0)}
          dataKey="v0"
          nameKey="slice"
          name={first?.label}
          isAnimationActive={false}
        />
      </PieChart>
    )
  }
  const xAxis = (
    <XAxis
      dataKey="category"
      type="category"
      allowDuplicatedCategory
      reversed={rtl}
      tickLine={false}
      axisLine={false}
    />
  )
  const yAxis = (
    <YAxis
      orientation={rtl ? "right" : "left"}
      tickLine={false}
      axisLine={false}
      width="auto"
      tickFormatter={(value: number) => first?.format(value) ?? String(value)}
    />
  )
  const parts = (
    <>
      <CartesianGrid vertical={false} />
      {xAxis}
      {yAxis}
      {tooltip}
      {legend}
    </>
  )
  const seriesKeys = data.series.map((_, s) => `v${s}`)
  if (type === "scatter") {
    const numericX = data.series.length > 1
    const ySeries = numericX ? seriesKeys.slice(1) : seriesKeys
    return (
      <ScatterChart>
        <CartesianGrid />
        <XAxis
          dataKey="x"
          type={numericX ? "number" : "category"}
          allowDuplicatedCategory
          reversed={rtl}
          tickLine={false}
          axisLine={false}
          name={numericX ? "v0" : "category"}
          tickFormatter={
            numericX
              ? (value: number) => first?.format(value) ?? String(value)
              : undefined
          }
        />
        <YAxis
          dataKey="y"
          type="number"
          orientation={rtl ? "right" : "left"}
          tickLine={false}
          axisLine={false}
          width="auto"
          tickFormatter={(value: number) =>
            data.series[numericX ? 1 : 0]?.format(value) ?? String(value)
          }
        />
        {tooltip}
        {legend}
        {ySeries.map((key) => (
          <Scatter
            key={key}
            name={key}
            data={rows
              .filter(
                (row) => row[key] !== null && (!numericX || row.v0 !== null)
              )
              .map((row) => ({
                ...row,
                x: numericX ? row.v0 : row.category,
                y: row[key],
              }))}
            fill={`var(--color-${key})`}
            isAnimationActive={false}
          />
        ))}
      </ScatterChart>
    )
  }
  if (type === "line") {
    return (
      <LineChart data={rows}>
        {parts}
        {seriesKeys.map((key) => (
          <Line
            key={key}
            dataKey={key}
            name={key}
            stroke={`var(--color-${key})`}
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    )
  }
  if (type === "area") {
    return (
      <AreaChart data={rows}>
        {parts}
        {seriesKeys.map((key) => (
          <Area
            key={key}
            dataKey={key}
            name={key}
            type="linear"
            stroke={`var(--color-${key})`}
            fill={`var(--color-${key})`}
            fillOpacity={0.4}
            connectNulls
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    )
  }
  return (
    <BarChart data={rows}>
      {parts}
      {seriesKeys.map((key) => (
        <Bar
          key={key}
          dataKey={key}
          name={key}
          fill={`var(--color-${key})`}
          radius={4}
          isAnimationActive={false}
        />
      ))}
    </BarChart>
  )
}

/** Charts the selected Cell Range: categories from its text column, one series per number column. */
export const DataGridChart = forwardRef(function DataGridChart<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  type: typeProp,
  defaultType = "bar",
  onTypeChange,
  types = dataGridChartTypes,
  cellSelection,
  categoryColumnId,
  maxPoints,
  className,
  ...props
}: DataGridChartProps<TData>) {
  const contextGrid = useContext(GridContext)
  const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
  if (!grid) {
    throw new Error("DataGridChart needs a grid prop outside <DataGridRoot>.")
  }
  const [ownType, setOwnType] = useState(defaultType)
  const type = typeProp ?? ownType
  const selection = grid.atoms.cellSelection
  const ranges = useSyncExternalStore(
    (listener) => {
      const subscription = selection.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => selection.get(),
    () => selection.get()
  )
  const displayRows = grid.getRowsInDisplayOrder()
  const columnIndexes = grid.getCellSelectionColumnIndexes()
  const data = useMemo(
    () =>
      getCellRangeChartData(grid, {
        cellSelection,
        categoryColumnId,
        maxPoints,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute when the selection, rows or column order change
    [
      grid,
      cellSelection,
      categoryColumnId,
      maxPoints,
      ranges,
      displayRows,
      columnIndexes,
    ]
  )
  const text = grid.getText()
  const rtl = grid.getDirection() === "rtl"
  const rows = useMemo(() => (data ? toChartRows(data) : []), [data])
  const config = useMemo(
    () => (data ? toChartConfig(data, type) : {}),
    [data, type]
  )
  const setType = (next: DataGridChartType) => {
    setOwnType(next)
    onTypeChange?.(next)
  }
  const number = new Intl.NumberFormat(grid.getLocale())
  return (
    <div
      role="figure"
      aria-label={text.chart}
      data-slot="data-grid-chart"
      data-chart-type={type}
      dir={rtl ? "rtl" : undefined}
      className={cn("flex min-h-0 flex-col gap-2 text-sm", className)}
      {...props}
    >
      {types.length > 1 ? (
        <div
          role="group"
          aria-label={text.chartType}
          className="flex flex-wrap gap-1"
        >
          {types.map((option) => (
            <Button
              key={option}
              type="button"
              size="sm"
              variant={option === type ? "secondary" : "ghost"}
              aria-pressed={option === type}
              onClick={() => setType(option)}
            >
              {text[typeLabel[option]] as string}
            </Button>
          ))}
        </div>
      ) : null}
      {data ? (
        <ChartContainer
          config={config}
          className="aspect-auto min-h-40 w-full flex-1"
        >
          {renderChart(type, data, rows, rtl)}
        </ChartContainer>
      ) : (
        <p
          data-slot="data-grid-chart-empty"
          className="flex min-h-40 flex-1 items-center justify-center text-muted-foreground"
        >
          {text.chartEmpty}
        </p>
      )}
      {data && data.rowCount > data.points.length ? (
        <p className="text-xs text-muted-foreground">
          {text.chartTruncated({
            shown: number.format(data.points.length),
            count: number.format(data.rowCount),
          })}
        </p>
      ) : null}
    </div>
  )
})
