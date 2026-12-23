"use client"

import {
  applyRowMove,
  DataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useMemo, useState } from "react"
import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"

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

// One color per month, told apart with color blindness too, in light and dark.
const monthColors =
  "[--month-1:#257de0] [--month-2:#f47230] [--month-3:#00b894] [--month-4:#f2a600] [--month-5:#ee7fac] [--month-6:#008a17] dark:[--month-1:#338ced] dark:[--month-2:#e76624] dark:[--month-3:#00a888] dark:[--month-4:#d28e05] dark:[--month-5:#e24d8b] dark:[--month-6:#0aac23]"

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
})

const monthColumns: DataGridColumnDef<MonthSales>[] = [
  {
    accessorKey: "month",
    header: "Month",
    size: 160,
    // the dot makes the table the pie's legend
    cell: ({ row }) => (
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className="size-2.5 rounded-full"
          style={{ background: row.original.fill }}
        />
        {row.original.month}
      </span>
    ),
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
          fill: `var(--month-${index + 1})`,
        }
      }),
    [seller]
  )
  return (
    <div className={`flex flex-wrap items-center gap-6 ${monthColors}`}>
      <DataGrid
        aria-label={`Monthly sales of ${seller.name}`}
        data={rows}
        columns={monthColumns}
        getRowId={(row) => row.month}
        className="min-w-96 flex-1"
        style={{ height: 40 + rows.length * 36 + 2 }}
      />
      <MonthPie seller={seller} rows={rows} />
    </div>
  )
}

function MonthPie({ seller, rows }: { seller: Seller; rows: MonthSales[] }) {
  return (
    <figure
      aria-label={`Share of ${seller.name}'s sales per month`}
      className="h-64 w-80 flex-none text-xs"
    >
      <ResponsiveContainer>
        <PieChart accessibilityLayer={false}>
          <Pie
            data={rows}
            dataKey="sales"
            nameKey="month"
            startAngle={90}
            endAngle={-270}
            outerRadius={90}
            stroke="var(--background)"
            strokeWidth={2}
            isAnimationActive={false}
            labelLine={false}
            label={({ x, y, textAnchor, index }) => (
              <text
                x={x}
                y={y}
                textAnchor={textAnchor}
                dominantBaseline="central"
                fill="var(--foreground)"
              >
                {rows[index ?? 0]?.month.slice(0, 3)}
              </text>
            )}
          />
          <Tooltip
            content={({ active, payload }) => {
              const month = payload?.[0]?.payload as MonthSales | undefined
              if (!active || !month) return null
              return (
                <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md">
                  <p className="font-medium">{month.month}</p>
                  <p className="text-muted-foreground tabular-nums">
                    {currency.format(month.sales)} (
                    {percent.format(month.share)})
                  </p>
                </div>
              )
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </figure>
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
      // keeps Detail Rows open when a drag replaces the rows
      autoResetExpanded={false}
      renderDetailRow={({ row }) => <SellerDetail seller={row.original} />}
      groupPanel
      quickSearch
      advancedFilter
      statusBar
      sidePanel
    />
  )
}
