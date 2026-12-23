"use client"

import {
  applyRowMove,
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type DataGridState,
  type EditMode,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useMemo, useState, type CSSProperties } from "react"
import { Label, Pie, PieChart, Sector } from "recharts"
import type { PieSectorShapeProps } from "recharts/types/polar/Pie"

import { Button } from "@/components/ui/button"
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

// Month columns are named after their month; the rest after their field.
function applyEdit(rows: Seller[], { changes }: EditTransaction): Seller[] {
  const edited = new Set(changes.map((change) => change.rowId))
  return rows.map((seller) => {
    if (!edited.has(seller.id)) return seller
    const next = { ...seller, monthly: [...seller.monthly] }
    for (const { rowId, columnId, newValue } of changes) {
      if (rowId !== seller.id) continue
      const month = months.indexOf(columnId)
      if (month >= 0) next.monthly[month] = Number(newValue)
      else Object.assign(next, { [columnId]: newValue })
    }
    return next
  })
}

const required = (value: unknown) =>
  String(value ?? "").trim() === "" ? "Enter a value" : null
const amount = (value: unknown) =>
  value == null || Number(value) < 0 ? "Enter 0 or more" : null

const columns: DataGridColumnDef<Seller>[] = [
  {
    id: "seller",
    header: "Seller",
    columns: [
      {
        accessorKey: "name",
        header: "Name",
        size: 170,
        editable: true,
        validate: required,
      },
      {
        accessorKey: "language",
        header: "Language",
        size: 140,
        editable: true,
        cellEditor: "select",
        editorOptions: [...new Set(regions.map(({ language }) => language))],
      },
      {
        accessorKey: "country",
        header: "Country",
        size: 140,
        editable: true,
        cellEditor: "select",
        editorOptions: regions.map(({ country }) => country),
      },
    ],
  },
  {
    id: "sells",
    header: "Sells",
    columns: [
      {
        accessorKey: "product",
        header: "Product",
        size: 140,
        editable: true,
        cellEditor: "select",
        editorOptions: products,
      },
      {
        accessorKey: "active",
        header: "Active",
        dataType: "boolean",
        editable: true,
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
        editable: true,
        validate: amount,
        aggregationFn: "mean",
        size: 150,
      },
      {
        accessorKey: "rating",
        header: "Rating",
        dataType: "number",
        editable: true,
        validate: (value) =>
          [1, 2, 3, 4, 5].includes(Number(value)) ? null : "Rate from 1 to 5",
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
      editable: true,
      validate: amount,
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
// One blue per month, light to dark; every step stays visible on its background.
const monthColors = [
  { light: "#84b9f3", dark: "#cce3fd" },
  { light: "#5ba2ef", dark: "#9dc8f7" },
  { light: "#338ced", dark: "#6aabf1" },
  { light: "#2370cd", dark: "#338ced" },
  { light: "#1757ac", dark: "#2370cd" },
  { light: "#0e3d7e", dark: "#1757ac" },
]

const chartConfig: ChartConfig = Object.fromEntries(
  months.map((month, index) => [
    month,
    { label: month, theme: monthColors[index]! },
  ])
)

function MonthLabel({ month }: { month: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-xs bg-(--light) dark:bg-(--dark)"
        style={
          {
            "--light": monthColors[months.indexOf(month)]?.light,
            "--dark": monthColors[months.indexOf(month)]?.dark,
          } as CSSProperties
        }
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
  {
    accessorKey: "sales",
    header: "Sales",
    dataType: "currency",
    size: 160,
    editable: true,
    validate: amount,
  },
  {
    accessorKey: "share",
    header: "Share of total",
    dataType: "percent",
    size: 160,
  },
]

interface SellerDetailProps {
  seller: Seller
  month: string
  onMonthChange: (month: string) => void
  onEdit: (transaction: EditTransaction) => void
}

function SellerDetail({
  seller,
  month: activeMonth,
  onMonthChange,
  onEdit,
}: SellerDetailProps) {
  const rows = useMemo(
    () =>
      months.map((month, index): MonthSales => {
        const sales = seller.monthly[index] ?? 0
        return {
          month,
          sales,
          share: sales / (total(seller) || 1),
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
        enableFillHandle
        // a month's row here is a month's column of the seller
        onEditTransaction={(transaction) =>
          onEdit({
            ...transaction,
            changes: transaction.changes.map((change) => ({
              ...change,
              rowId: seller.id,
              columnId: change.rowId,
            })),
          })
        }
        className="min-w-96 flex-1"
        style={{ height: 40 + rows.length * 36 + 2 }}
      />
      <MonthChart
        seller={seller}
        rows={rows}
        activeMonth={activeMonth}
        onMonthChange={onMonthChange}
      />
    </div>
  )
}

function MonthChart({
  seller,
  rows,
  activeMonth,
  onMonthChange,
}: {
  seller: Seller
  rows: MonthSales[]
  activeMonth: string
  onMonthChange: (month: string) => void
}) {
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
            onValueChange={(month) => month && onMonthChange(month)}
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
              onClick={(_, index) => onMonthChange(months[index]!)}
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

const editModes: { mode: EditMode; label: string; hint: string }[] = [
  {
    mode: "cell",
    label: "Cell",
    hint: "Double-click a cell or press Enter to edit it.",
  },
  {
    mode: "row",
    label: "Row",
    hint: "Double-click a cell or press Enter to edit its whole row, then save or cancel the row.",
  },
]

export function FullLayoutExample() {
  const [rows, setRows] = useState(() => makeSellers(1_000))
  const [editMode, setEditMode] = useState<EditMode>("cell")
  const [editingRow, setEditingRow] =
    useState<DataGridState["editingRow"]>(null)
  // the month each seller's chart shows, kept while its Detail Row is closed
  const [chartMonths, setChartMonths] = useState<Record<string, string>>({})
  const edit = (transaction: EditTransaction) =>
    setRows((old) => applyEdit(old, transaction))
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <div
          role="group"
          aria-label="Edit by"
          className="flex items-center gap-1"
        >
          <span className="me-1 font-medium">Edit by</span>
          {editModes.map(({ mode, label }) => (
            <Button
              key={mode}
              size="sm"
              variant={mode === editMode ? "secondary" : "ghost"}
              aria-pressed={mode === editMode}
              // the open row is saved or cancelled first
              disabled={editingRow !== null}
              onClick={() => setEditMode(mode)}
            >
              {label}
            </Button>
          ))}
        </div>
        <p className="text-muted-foreground">
          {editModes.find(({ mode }) => mode === editMode)?.hint} Drag the
          square on a selected cell&apos;s corner to fill the next rows.
        </p>
      </div>
      <DataGrid
        aria-label="Sellers"
        className="min-h-96 flex-1"
        data={rows}
        columns={columns}
        getRowId={(seller) => seller.id}
        editMode={editMode}
        enableFillHandle
        onEditTransaction={edit}
        state={{ editingRow }}
        onEditingRowChange={(updater) =>
          setEditingRow((old) => functionalUpdate(updater, old))
        }
        enableRowSelection
        enableRowDragging
        onRowMove={(move) => setRows((old) => applyRowMove(old, move))}
        renderDetailRow={({ row }) => (
          <SellerDetail
            seller={row.original}
            month={chartMonths[row.id] ?? months[0]!}
            onMonthChange={(month) =>
              setChartMonths((old) => ({ ...old, [row.id]: month }))
            }
            onEdit={edit}
          />
        )}
        groupPanel
        quickSearch
        advancedFilter
        statusBar
        sidePanel
      />
    </div>
  )
}
