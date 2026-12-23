"use client"

import {
  applyRowMove,
  DataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useMemo, useState } from "react"
import { Label, Pie, PieChart, Sector } from "recharts"
import type { PieSectorShapeProps } from "recharts/types/polar/Pie"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const months = ["January", "February", "March", "April", "May", "June"]
const people = ["Ana", "Bram", "Chidi", "Dara", "Elif", "Femi", "Gita", "Hugo"]
const surnames = ["Costa", "Visser", "Okafor", "Lund", "Kaya", "Silva", "Rao"]
const regions = [
  { country: "Portugal", language: "Portuguese" },
  { country: "Netherlands", language: "Dutch" },
  { country: "Nigeria", language: "English" },
  { country: "Norway", language: "Norwegian" },
  { country: "Turkey", language: "Turkish" },
  { country: "Brazil", language: "Portuguese" },
]
const products = ["Desk", "Lamp", "Chair", "Monitor", "Kettle"]

interface Seller {
  id: string
  name: string
  language: string
  country: string
  product: string
  active: boolean
  balance: number
  rating: number
  monthly: number[]
}

function makeSellers(count: number): Seller[] {
  let seed = 11
  const next = (max: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % max
  }
  return Array.from({ length: count }, (_, index) => ({
    id: `seller-${index + 1}`,
    name: `${people[next(people.length)]} ${surnames[next(surnames.length)]}`,
    ...regions[next(regions.length)]!,
    product: products[next(products.length)]!,
    active: next(3) > 0,
    balance: 1_000 + next(90_000),
    rating: 1 + next(5),
    monthly: months.map(() => 5_000 + next(70_000)),
  }))
}

const total = (seller: Seller) =>
  seller.monthly.reduce((sum, value) => sum + value, 0)

const columns: DataGridColumnDef<Seller>[] = [
  {
    id: "seller",
    header: "Seller",
    columns: [
      { accessorKey: "name", header: "Name", size: 170 },
      { accessorKey: "language", header: "Language", size: 140 },
      { accessorKey: "country", header: "Country", size: 140 },
    ],
  },
  {
    id: "sells",
    header: "Sells",
    columns: [
      { accessorKey: "product", header: "Product", size: 140 },
      {
        accessorKey: "active",
        header: "Active",
        dataType: "boolean",
        size: 120,
      },
    ],
  },
  {
    id: "performance",
    header: "Performance",
    columns: [
      {
        accessorKey: "balance",
        header: "Balance",
        dataType: "currency",
        aggregationFn: "mean",
        size: 150,
      },
      {
        accessorKey: "rating",
        header: "Rating",
        dataType: "number",
        aggregationFn: "mean",
        size: 130,
      },
    ],
  },
  {
    id: "total",
    header: "Total sales",
    accessorFn: total,
    dataType: "currency",
    aggregationFn: "sum",
    size: 160,
  },
  {
    id: "monthly",
    header: "Monthly breakdown",
    columns: months.map((month, index): DataGridColumnDef<Seller> => ({
      id: month,
      header: month,
      accessorFn: (seller) => seller.monthly[index],
      dataType: "currency",
      size: 140,
    })),
  },
]

interface MonthSales {
  month: string
  sales: number
  share: number
  fill: string
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})
const chartConfig: ChartConfig = Object.fromEntries(
  months.map((month, index) => [
    month,
    { label: month, color: `var(--chart-${index + 1})` },
  ])
)

function MonthLabel({ month }: { month: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-xs"
        style={{ background: chartConfig[month]?.color }}
      />
      {month}
    </span>
  )
}

const monthColumns: DataGridColumnDef<MonthSales>[] = [
  {
    accessorKey: "month",
    header: "Month",
    size: 160,
    // the swatch makes the table the chart's legend
    cell: ({ row }) => <MonthLabel month={row.original.month} />,
  },
  { accessorKey: "sales", header: "Sales", dataType: "currency", size: 160 },
  {
    accessorKey: "share",
    header: "Share of total",
    dataType: "percent",
    size: 160,
  },
]

function SellerDetail({ seller }: { seller: Seller }) {
  const rows = useMemo(
    () =>
      months.map((month, index): MonthSales => {
        const sales = seller.monthly[index] ?? 0
        return {
          month,
          sales,
          share: sales / total(seller),
          fill: `var(--color-${month})`,
        }
      }),
    [seller]
  )
  return (
    <div className="flex flex-wrap items-start gap-6">
      <DataGrid
        aria-label={`Monthly sales of ${seller.name}`}
        data={rows}
        columns={monthColumns}
        getRowId={(row) => row.month}
        className="min-w-96 flex-1"
        style={{ height: 40 + rows.length * 36 + 2 }}
      />
      <MonthChart seller={seller} rows={rows} />
    </div>
  )
}

function MonthChart({ seller, rows }: { seller: Seller; rows: MonthSales[] }) {
  const [activeMonth, setActiveMonth] = useState(months[0]!)
  const activeIndex = months.indexOf(activeMonth)

  const renderSector = ({
    index,
    outerRadius = 0,
    ...props
  }: PieSectorShapeProps) =>
    index === activeIndex ? (
      <g>
        <Sector {...props} outerRadius={outerRadius + 6} />
        <Sector
          {...props}
          innerRadius={outerRadius + 8}
          outerRadius={outerRadius + 16}
        />
      </g>
    ) : (
      <Sector {...props} outerRadius={outerRadius} />
    )

  return (
    <Card size="sm" className="w-80 flex-none gap-2">
      <CardHeader>
        <CardTitle>Sales per month</CardTitle>
        <CardDescription>January - June</CardDescription>
        <CardAction>
          <Select
            value={activeMonth}
            onValueChange={(month) => month && setActiveMonth(month)}
          >
            <SelectTrigger
              size="sm"
              className="w-32"
              aria-label={`Month of ${seller.name}'s sales`}
            >
              <SelectValue>
                {(month: string) => <MonthLabel month={month} />}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              {months.map((month) => (
                <SelectItem key={month} value={month}>
                  <MonthLabel month={month} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square w-full max-w-52"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, name) => (
                    <>
                      <MonthLabel month={String(name)} />
                      <span className="ms-auto font-medium tabular-nums">
                        {currency.format(Number(value))}
                      </span>
                    </>
                  )}
                />
              }
            />
            <Pie
              data={rows}
              dataKey="sales"
              nameKey="month"
              innerRadius={52}
              outerRadius={82}
              stroke="var(--card)"
              strokeWidth={2}
              shape={renderSector}
              onClick={(_, index) => setActiveMonth(months[index]!)}
              isAnimationActive={false}
            >
              <Label
                content={({ viewBox }) => {
                  if (!viewBox || !("cx" in viewBox)) return null
                  const { cx, cy = 0 } = viewBox
                  return (
                    <text x={cx} y={cy} textAnchor="middle">
                      <tspan
                        x={cx}
                        y={cy + 2}
                        className="fill-foreground text-xl font-bold"
                      >
                        {currency.format(rows[activeIndex]?.sales ?? 0)}
                      </tspan>
                      <tspan
                        x={cx}
                        y={cy + 20}
                        className="fill-muted-foreground"
                      >
                        Sales
                      </tspan>
                    </text>
                  )
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export function FullLayoutExample() {
  const sellers = useMemo(() => makeSellers(1_000), [])
  const [rows, setRows] = useState(sellers)
  return (
    <DataGrid
      aria-label="Sellers"
      className="min-h-96 flex-1"
      data={rows}
      columns={columns}
      getRowId={(seller) => seller.id}
      enableRowSelection
      enableRowDragging
      onRowMove={(move) => setRows((old) => applyRowMove(old, move))}
      renderDetailRow={({ row }) => <SellerDetail seller={row.original} />}
      groupPanel
      quickSearch
      advancedFilter
      statusBar
      sidePanel
    />
  )
}
