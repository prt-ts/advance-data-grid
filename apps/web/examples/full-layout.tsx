"use client"

import {
  applyRowMove,
  createAsyncPickerCellEditor,
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type DataGridInstance,
  type DataGridState,
  type EditMode,
  type EditTransaction,
  type GridCellEditor,
  type GridCellEditorProps,
} from "@prt-ts/advance-data-grid"
import {
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react"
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
const channels = ["Online", "Retail", "Wholesale", "Marketplace"]
const tags = ["priority", "seasonal", "trial", "export"]
const plans = ["Basic", "Plus", "Pro"]
const colours = ["#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed"]
const managers = [
  "Ada Lovelace",
  "Alan Turing",
  "Barbara Liskov",
  "Frances Allen",
  "Grace Hopper",
  "Katherine Johnson",
  "Margaret Hamilton",
  "Radia Perlman",
]
const notes = [
  "Prefers a call before every delivery.\nAsk for the warehouse manager and confirm the loading bay the day before.",
  "Contract is up for renewal this year. Wants volume pricing on the two best-selling products and a longer payment term.",
  "New storefront opens in spring.\nSend updated product photos and the price list.",
  "",
]

interface Seller {
  id: string
  name: string
  language: string
  country: string
  product: string
  channels: string[]
  tags: string[]
  colour: string
  active: boolean
  featured: boolean
  manager: string | null
  plan: string
  address: string
  notes: string
  joined: Date | null
  lastContact: Date | null
  callsFrom: string | null
  balance: number
  commission: number
  orders: number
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
    channels: channels.filter((_, channel) => (index + channel) % 3 === 0),
    tags: index % 2 ? [tags[index % tags.length]!] : [],
    colour: colours[index % colours.length]!,
    featured: index % 4 === 0,
    manager: index % 6 === 5 ? null : managers[index % managers.length]!,
    plan: plans[index % plans.length]!,
    address: `${10 + (index % 90)} Market Street\nUnit ${1 + (index % 12)}`,
    notes: notes[index % notes.length]!,
    joined: new Date(2020 + (index % 6), index % 12, 1 + (index % 28)),
    lastContact:
      index % 5 === 4
        ? null
        : new Date(2026, index % 12, 1 + (index % 28), 9 + (index % 8), 30),
    callsFrom: `${String(8 + (index % 4)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
    commission: (index % 16) / 100,
    orders: 5 + ((index * 37) % 400),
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

const share = (value: unknown) =>
  value == null || Number(value) < 0 || Number(value) > 1
    ? "Enter 0% to 100%"
    : null

// A stand-in for a server search.
function searchManagers(query: string, signal: AbortSignal) {
  return new Promise<string[]>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        resolve(
          managers.filter((name) =>
            name.toLowerCase().includes(query.toLowerCase())
          )
        ),
      300
    )
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

// A custom Cell Editor: the same props as the built-in ones.
function PlanEditor({
  value,
  label,
  onValueChange,
}: GridCellEditorProps<Seller, string>) {
  return (
    <select
      aria-label={label}
      defaultValue={value}
      onChange={(event) => onValueChange(event.target.value)}
      className="h-full w-full bg-transparent outline-none"
    >
      {plans.map((plan) => (
        <option key={plan}>{plan}</option>
      ))}
    </select>
  )
}

const planEditor: GridCellEditor<Seller, string> = { component: PlanEditor }

const badgeColors: Record<string, string> = {
  Online: "var(--chart-1)",
  Retail: "var(--chart-7)",
  Wholesale: "var(--chart-3)",
  Marketplace: "var(--chart-2)",
  priority: "var(--chart-8)",
  seasonal: "var(--chart-4)",
  trial: "var(--chart-5)",
  export: "var(--chart-6)",
}

function Badges({ values }: { values: string[] }) {
  return (
    <span className="flex gap-1 overflow-hidden">
      {values.map((value) => (
        <span
          key={value}
          className="flex items-center gap-1.5 rounded-md border border-border bg-background px-1.5 py-0.5 text-xs font-medium"
        >
          <span
            aria-hidden
            className="size-1.5 rounded-full"
            style={{ background: badgeColors[value] ?? "var(--primary)" }}
          />
          {value}
        </span>
      ))}
    </span>
  )
}

function Stars({ value }: { value: unknown }) {
  const rating = Number(value ?? 0)
  // a filled series can run past 5; the cell is then marked invalid
  const filled = Math.min(5, Math.max(0, Math.round(rating) || 0))
  return (
    <span>
      <span aria-hidden className="text-(--chart-4)">
        {"★".repeat(filled)}
        <span className="text-muted-foreground">{"☆".repeat(5 - filled)}</span>
      </span>
      <span className="sr-only">{rating} of 5</span>
    </span>
  )
}

// Every kind of Cell Editor is used by at least one column.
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
      {
        accessorKey: "manager",
        header: "Manager",
        size: 170,
        editable: true,
        cellEditor: createAsyncPickerCellEditor<Seller>({
          loadOptions: (query, { signal }) => searchManagers(query, signal),
        }),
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
        accessorKey: "channels",
        header: "Channels",
        size: 190,
        editable: true,
        cellEditor: "multiSelect",
        editorOptions: channels,
        cell: ({ getValue }) => <Badges values={getValue<string[]>()} />,
      },
      {
        accessorKey: "tags",
        header: "Tags",
        size: 160,
        editable: true,
        cellEditor: "tags",
        cell: ({ getValue }) => <Badges values={getValue<string[]>()} />,
      },
      {
        accessorKey: "colour",
        header: "Colour",
        size: 130,
        editable: true,
        cellEditor: "colour",
        cell: ({ getValue }) => (
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-4 rounded-sm border border-border"
              style={{ background: getValue<string>() }}
            />
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: "active",
        header: "Active",
        dataType: "boolean",
        editable: true,
        size: 120,
      },
      {
        accessorKey: "featured",
        header: "Featured",
        dataType: "boolean",
        cellEditor: "switch",
        editable: true,
        size: 120,
      },
    ],
  },
  {
    id: "contact",
    header: "Contact",
    columns: [
      {
        accessorKey: "notes",
        header: "Notes",
        size: 260,
        editable: true,
        cellEditor: "longText",
      },
      {
        accessorKey: "address",
        header: "Address",
        size: 200,
        editable: true,
        cellEditor: "longText",
      },
      {
        accessorKey: "joined",
        header: "Joined",
        dataType: "date",
        size: 140,
        editable: true,
      },
      {
        accessorKey: "lastContact",
        header: "Last contact",
        dataType: "datetime",
        size: 200,
        editable: true,
      },
      {
        accessorKey: "callsFrom",
        header: "Calls from",
        dataType: "time",
        size: 130,
        editable: true,
      },
    ],
  },
  {
    id: "performance",
    header: "Performance",
    columns: [
      {
        accessorKey: "plan",
        header: "Plan",
        size: 110,
        editable: true,
        cellEditor: "plan",
      },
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
        accessorKey: "commission",
        header: "Commission",
        dataType: "percent",
        editable: true,
        validate: share,
        aggregationFn: "mean",
        size: 140,
      },
      {
        accessorKey: "orders",
        header: "Orders",
        dataType: "number",
        editable: true,
        validate: amount,
        aggregationFn: "sum",
        size: 120,
      },
      {
        accessorKey: "rating",
        header: "Rating",
        dataType: "number",
        cellEditor: "rating",
        cell: ({ getValue }) => <Stars value={getValue()} />,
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
  /** The Grid of sellers: edits here go through it, so it undoes them too. */
  sellers: Pick<
    DataGridInstance<Seller>,
    "applyEditTransaction" | "getEditHistoryActionForKey" | "undo" | "redo"
  >
}

function SellerDetail({
  seller,
  month: activeMonth,
  onMonthChange,
  sellers,
}: SellerDetailProps) {
  const handleKeyDown = (event: KeyboardEvent) => {
    // an open Cell Editor undoes its own text
    if (event.target instanceof HTMLInputElement) return
    const action = sellers.getEditHistoryActionForKey(event)
    if (!action) return
    event.preventDefault()
    sellers[action]()
  }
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
    <div className="flex flex-wrap items-start gap-6" onKeyDown={handleKeyDown}>
      <DataGrid
        aria-label={`Monthly sales of ${seller.name}`}
        data={rows}
        columns={monthColumns}
        getRowId={(row) => row.month}
        enableFillHandle
        enableColumnSelection
        editHistoryDepth={0}
        // a month's row here is a month's column of the seller
        onEditTransaction={(transaction) =>
          sellers.applyEditTransaction({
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
          square on a selected cell&apos;s corner to fill the next rows. Click a
          column or group header to select its columns; the button in a header
          sorts.
        </p>
      </div>
      <DataGrid
        aria-label="Sellers"
        className="min-h-96 flex-1"
        data={rows}
        columns={columns}
        getRowId={(seller) => seller.id}
        editMode={editMode}
        cellEditors={{ plan: planEditor }}
        enableFillHandle
        enableColumnSelection
        onEditTransaction={(transaction) =>
          setRows((old) => applyEdit(old, transaction))
        }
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
            sellers={row.table}
          />
        )}
        // striped="rows"
        groupPanel
        undoRedo
        quickSearch
        advancedFilter
        statusBar
        enablePagination
        initialState={{ pagination: { pageIndex: 0, pageSize: 50 } }}
        sidePanel
      />
    </div>
  )
}
