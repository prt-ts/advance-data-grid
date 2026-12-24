"use client"

import {
  functionalUpdate,
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid/headless"
import { useMemo, useState } from "react"

import { Button, Controls, DataGrid, Note, Page, Stack } from "@/examples/ui"

interface OrderLine {
  sku: string
  product: string
  quantity: number
  price: number
}

interface Order {
  id: string
  customer: string
  placed: Date
  note: string
  lines: OrderLine[]
}

const products = [
  "Desk lamp",
  "Oak desk",
  "Office chair",
  "Notebook",
  "Monitor arm",
  "Pen set",
  "Bookshelf",
]
const customers = [
  "Ada Lovelace",
  "Grace Hopper",
  "Alan Turing",
  "Katherine Johnson",
  "Linus Torvalds",
  "Barbara Liskov",
]
const notes = [
  "",
  "Leave at the side door.",
  "Gift wrap every item and add a card that says happy birthday; the customer will call to confirm the delivery window before dispatch.",
]

function makeOrders(count: number): Order[] {
  return Array.from({ length: count }, (_, n) => ({
    id: `SO-${10001 + n}`,
    customer: customers[n % customers.length]!,
    placed: new Date(2026, n % 12, (n % 28) + 1),
    note: notes[n % notes.length]!,
    // no lines on every seventh order, so it has no Detail Row
    lines: Array.from({ length: n % 7 === 6 ? 0 : (n % 6) + 1 }, (_, i) => ({
      sku: `${n}-${i}`,
      product: products[(n + i) % products.length]!,
      quantity: ((n * 7 + i * 3) % 9) + 1,
      price: 12 + ((n * 13 + i * 29) % 400),
    })),
  }))
}

const total = (order: Order) =>
  order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0)

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Order", size: 150 },
  { accessorKey: "customer", header: "Customer", size: 200 },
  { accessorKey: "placed", header: "Placed", dataType: "date", size: 140 },
  {
    id: "lines",
    accessorFn: (order) => order.lines.length,
    header: "Lines",
    dataType: "number",
    size: 100,
  },
  {
    id: "total",
    accessorFn: total,
    header: "Total",
    dataType: "currency",
    size: 140,
  },
]

const lineColumns: DataGridColumnDef<OrderLine>[] = [
  { accessorKey: "product", header: "Product", size: 200 },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 120,
  },
  { accessorKey: "price", header: "Price", dataType: "currency", size: 130 },
  {
    id: "amount",
    accessorFn: (line) => line.quantity * line.price,
    header: "Amount",
    dataType: "currency",
    size: 140,
  },
]

function OrderDetail({ order }: { order: Order }) {
  return (
    <Stack>
      {order.note ? <Note>{order.note}</Note> : null}
      <DataGrid
        aria-label={`Lines of order ${order.id}`}
        data={order.lines}
        columns={lineColumns}
        getRowId={(line) => line.sku}
        style={{ height: 40 + order.lines.length * 36 + 2, maxWidth: 594 }}
      />
    </Stack>
  )
}

export function DetailRowsExample() {
  const orders = useMemo(() => makeOrders(10_000), [])
  const [expanded, setExpanded] = useState<DataGridState["expanded"]>({
    "SO-10002": true,
  })
  return (
    <Page>
      <Controls>
        <Button onClick={() => setExpanded(true)}>Expand all</Button>
        <Button onClick={() => setExpanded({})}>Collapse all</Button>
      </Controls>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={orderColumns}
        getRowId={(order) => order.id}
        getRowHasDetail={(row) => row.original.lines.length > 0}
        renderDetailRow={({ row }) => <OrderDetail order={row.original} />}
        state={{ expanded }}
        onExpandedChange={(updater) =>
          setExpanded((old) => functionalUpdate(updater, old))
        }
      />
      <Note>
        Each Detail Row holds its own Grid of order lines. Sort or resize a
        nested Grid, then collapse the order or scroll it away: the nested Grid
        comes back as you left it.
      </Note>
    </Page>
  )
}
