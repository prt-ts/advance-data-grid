"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { useEffect, useState } from "react"

import { Checkbox, DataGrid, InlineField, Note, Page } from "@/examples/ui"

interface Quote {
  symbol: string
  bid: number
  ask: number
  volume: number
  name: string
}

const symbols = [
  ["ACME", "Acme Corp"],
  ["GLBX", "Globex"],
  ["INIT", "Initech"],
  ["UMBR", "Umbrella"],
  ["HOOL", "Hooli"],
  ["STRK", "Stark Industries"],
  ["WAYN", "Wayne Enterprises"],
  ["CYBD", "Cyberdyne"],
  ["SOYL", "Soylent"],
  ["TYRL", "Tyrell"],
] as const

const initialQuotes: Quote[] = symbols.map(([symbol, name], i) => ({
  symbol,
  name,
  bid: 50 + i * 7.25,
  ask: 50.1 + i * 7.25,
  volume: 10_000 + i * 1_500,
}))

const columns: DataGridColumnDef<Quote>[] = [
  { accessorKey: "symbol", header: "Symbol", size: 100 },
  { accessorKey: "name", header: "Name (no flash)", size: 200 },
  {
    accessorKey: "bid",
    header: "Bid (500 ms)",
    dataType: "currency",
    enableCellFlash: true,
  },
  {
    accessorKey: "ask",
    header: "Ask (1.5 s)",
    dataType: "currency",
    enableCellFlash: true,
    cellFlashDuration: 1500,
  },
  {
    accessorKey: "volume",
    header: "Volume (200 ms)",
    dataType: "number",
    enableCellFlash: true,
    cellFlashDuration: 200,
  },
]

const round = (value: number) => Math.round(value * 100) / 100

function tick(quotes: Quote[]) {
  const index = Math.floor(Math.random() * quotes.length)
  return quotes.map((quote, i) => {
    if (i !== index) return quote
    const move = round((Math.random() - 0.5) * 2)
    return {
      ...quote,
      bid: round(quote.bid + move),
      ask: round(quote.ask + move),
      volume: quote.volume + Math.floor(Math.random() * 500),
    }
  })
}

export function CellFlashExample() {
  const [quotes, setQuotes] = useState(initialQuotes)
  const [live, setLive] = useState(true)

  useEffect(() => {
    if (!live) return
    const timer = setInterval(() => setQuotes(tick), 400)
    return () => clearInterval(timer)
  }, [live])

  return (
    <Page>
      <InlineField>
        <Checkbox
          checked={live}
          onChange={(event) => setLive(event.target.checked)}
        />
        Live updates
      </InlineField>
      <DataGrid
        aria-label="Live quotes"
        data={quotes}
        columns={columns}
        getRowId={(quote) => quote.symbol}
      />
      <Note>
        With reduced motion turned on in your system settings, changed cells are
        highlighted without fading.
      </Note>
    </Page>
  )
}
