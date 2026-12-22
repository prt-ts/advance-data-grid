import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import type { CSSProperties } from "react"
import { afterEach, expect, test } from "vitest"
import { cdp } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Quote {
  id: string
  symbol: string
  price: number
}

const quotes: Quote[] = [
  { id: "a", symbol: "ACME", price: 10 },
  { id: "b", symbol: "GLOBEX", price: 20 },
]

const columns: DataGridColumnDef<Quote>[] = [
  { accessorKey: "symbol", header: "Symbol", enableCellFlash: true },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "number",
    enableCellFlash: true,
    cellFlashDuration: 300,
  },
]

const transparent = "rgba(0, 0, 0, 0)"
const backgroundOf = (element: Element) =>
  getComputedStyle(element).backgroundColor

function QuoteGrid({ data }: { data: Quote[] }) {
  return (
    <DataGrid
      aria-label="Quotes"
      data={data}
      columns={columns}
      getRowId={(quote) => quote.id}
      style={{ height: 200, width: 400 }}
    />
  )
}

test("a cell flashes when new rows change its value, then fades back", async () => {
  const screen = await render(<QuoteGrid data={quotes} />)
  const price = screen.getByRole("gridcell", { name: "10" })
  await expect.element(price).toBeVisible()
  expect(backgroundOf(price.element())).toBe(transparent)

  await screen.rerender(
    <QuoteGrid data={[{ ...quotes[0]!, price: 11 }, quotes[1]!]} />
  )

  const changed = screen.getByRole("gridcell", { name: "11" })
  await expect.poll(() => backgroundOf(changed.element())).not.toBe(transparent)
  expect(
    backgroundOf(screen.getByRole("gridcell", { name: "20" }).element())
  ).toBe(transparent)
  expect(
    backgroundOf(screen.getByRole("gridcell", { name: "ACME" }).element())
  ).toBe(transparent)
  await expect.poll(() => backgroundOf(changed.element())).toBe(transparent)
})

interface Stock {
  id: string
  bid: number
  ask: number
  volume: number
}

const stockColumns: DataGridColumnDef<Stock>[] = [
  {
    accessorKey: "bid",
    header: "Bid",
    enableCellFlash: true,
    cellFlashDuration: 150,
  },
  {
    accessorKey: "ask",
    header: "Ask",
    enableCellFlash: true,
    cellFlashDuration: 3000,
  },
  { accessorKey: "volume", header: "Volume" },
]

function StockGrid({ data }: { data: Stock[] }) {
  return (
    <DataGrid
      aria-label="Stocks"
      data={data}
      columns={stockColumns}
      getRowId={(stock) => stock.id}
      style={{ height: 200, width: 600 }}
    />
  )
}

test("each column sets whether its cells flash and for how long", async () => {
  const screen = await render(
    <StockGrid data={[{ id: "s", bid: 1, ask: 2, volume: 100 }]} />
  )
  await expect
    .element(screen.getByRole("gridcell", { name: "100" }))
    .toBeVisible()

  await screen.rerender(
    <StockGrid data={[{ id: "s", bid: 5, ask: 6, volume: 200 }]} />
  )

  const bid = screen.getByRole("gridcell", { name: "5" }).element()
  const ask = screen.getByRole("gridcell", { name: "6" }).element()
  const volume = screen.getByRole("gridcell", { name: "200" }).element()
  await expect.poll(() => backgroundOf(ask)).not.toBe(transparent)
  await expect.poll(() => backgroundOf(bid)).toBe(transparent)
  expect(backgroundOf(ask)).not.toBe(transparent)
  expect(backgroundOf(volume)).toBe(transparent)
})

const emulateReducedMotion = (value: "reduce" | "no-preference") =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  })

afterEach(() => emulateReducedMotion("no-preference"))

test("under reduced motion a changed cell is highlighted without fading", async () => {
  await emulateReducedMotion("reduce")
  const screen = await render(
    <StockGrid data={[{ id: "s", bid: 1, ask: 2, volume: 100 }]} />
  )
  await expect
    .element(screen.getByRole("gridcell", { name: "1" }))
    .toBeVisible()

  await screen.rerender(
    <StockGrid data={[{ id: "s", bid: 1, ask: 7, volume: 100 }]} />
  )

  const ask = screen.getByRole("gridcell", { name: "7" }).element()
  await expect.poll(() => backgroundOf(ask)).not.toBe(transparent)
  const highlight = backgroundOf(ask)
  await new Promise((resolve) => setTimeout(resolve, 1000))
  expect(backgroundOf(ask)).toBe(highlight)
})

test("the flash colour comes from the --data-grid-cell-flash theme variable", async () => {
  await emulateReducedMotion("reduce")
  const Themed = ({ data }: { data: Stock[] }) => (
    <div
      style={{ "--data-grid-cell-flash": "rgb(0, 128, 0)" } as CSSProperties}
    >
      <StockGrid data={data} />
    </div>
  )
  const screen = await render(
    <Themed data={[{ id: "s", bid: 1, ask: 2, volume: 100 }]} />
  )
  await expect
    .element(screen.getByRole("gridcell", { name: "2" }))
    .toBeVisible()

  await screen.rerender(
    <Themed data={[{ id: "s", bid: 1, ask: 3, volume: 100 }]} />
  )

  const ask = screen.getByRole("gridcell", { name: "3" }).element()
  await expect.poll(() => backgroundOf(ask)).toBe("rgb(0, 128, 0)")
})

interface Shipment {
  id: string
  shippedOn: Date
  weight: number
}

const shipmentColumns: DataGridColumnDef<Shipment>[] = [
  {
    accessorKey: "shippedOn",
    header: "Shipped",
    dataType: "date",
    enableCellFlash: true,
  },
  { accessorKey: "weight", header: "Weight", enableCellFlash: true },
]

test("fresh rows with the same values do not flash", async () => {
  const shipment = () => ({
    id: "x",
    shippedOn: new Date(2024, 0, 2),
    weight: 4,
  })
  const Grid = ({ data }: { data: Shipment[] }) => (
    <DataGrid
      aria-label="Shipments"
      data={data}
      columns={shipmentColumns}
      getRowId={(row) => row.id}
      style={{ height: 200, width: 400 }}
    />
  )
  const screen = await render(<Grid data={[shipment()]} />)
  const weight = screen.getByRole("gridcell", { name: "4" })
  await expect.element(weight).toBeVisible()

  await screen.rerender(<Grid data={[shipment()]} />)

  await new Promise((resolve) => setTimeout(resolve, 50))
  for (const cell of screen.getByRole("gridcell").elements()) {
    expect(backgroundOf(cell)).toBe(transparent)
  }
})
