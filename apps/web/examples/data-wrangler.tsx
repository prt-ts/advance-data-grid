"use client"

import {
  downloadWranglerExcel,
  parseExcel,
} from "@prt-ts/advance-data-grid/excel"
import { MonacoJsonView } from "@prt-ts/advance-data-grid/monaco"
import {
  parseCsv,
  type WranglerSheet,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { useMemo, useRef, useState } from "react"

import { makeOrders } from "@/examples/nested-orders"
import { Button, DataWrangler } from "@/examples/ui"

const people = [
  "ana costa",
  "Bram Visser",
  " Chidi Okafor",
  "DARA LUND",
  "Elif Kaya ",
]
const cities = ["Lisbon", "lisbon", "Oslo", "Lagos", "Utrecht", null]
const products = ["Desk", "Lamp", "Chair", "Monitor", "Kettle"]

// Sales as they come out of a real system: gaps, stray spaces, mixed case, numbers and dates as text.
function makeMessySales(count: number) {
  let seed = 23
  const next = (max: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % max
  }
  const rows = Array.from({ length: count }, (_, index) => ({
    order: 1_000 + index,
    customer: people[next(people.length)]!,
    city: cities[next(cities.length)]!,
    product: products[next(products.length)]!,
    quantity: next(12) === 0 ? null : 1 + next(20),
    price: next(15) === 0 ? "n/a" : `${10 + next(900)}.${next(10)}${next(10)}`,
    ordered: `2024-${String(1 + next(12)).padStart(2, "0")}-${String(1 + next(28)).padStart(2, "0")}`,
    paid: next(4) > 0,
  }))
  return rows.map((row, index) =>
    index % 40 === 39 ? { ...rows[index - 1]! } : row
  )
}

const firstSteps: WranglerStep[] = [
  {
    id: "step-1",
    operation: "dropDuplicates",
    params: { columns: [], keep: "first" },
  },
  { id: "step-2", operation: "trimText", params: { columns: ["customer"] } },
  {
    id: "step-3",
    operation: "changeType",
    params: { column: "price", type: "number" },
  },
]

const customers = people.map((name, index) => ({
  customer: name.trim(),
  city: cities[index] ?? null,
  since: `${2016 + index}-0${index + 1}-15`,
  discount: [0, 5, 5, null, 10][index],
}))

async function readFile(file: File): Promise<WranglerSheet[]> {
  return /\.xlsx$/i.test(file.name)
    ? parseExcel(file)
    : [{ name: file.name, ...parseCsv(await file.text()) }]
}

export function DataWranglerExample() {
  const sales = useMemo<WranglerSheet[]>(
    () => [
      { name: "Sales", data: makeMessySales(2_000), steps: firstSteps },
      { name: "Customers", data: customers },
      { name: "Orders", data: makeOrders(60) },
    ],
    []
  )
  const [file, setFile] = useState<{
    name: string
    sheets: WranglerSheet[]
    version: number
  }>()
  const [error, setError] = useState<string>()
  const inputRef = useRef<HTMLInputElement>(null)

  const open = async (chosen: File) => {
    try {
      const sheets = await readFile(chosen)
      if (!sheets.length) throw new Error("The file is empty.")
      setFile((old) => ({
        name: chosen.name,
        sheets,
        version: (old?.version ?? 0) + 1,
      }))
      setError(undefined)
    } catch {
      setError(`Couldn't read ${chosen.name}`)
    }
  }

  return (
    <DataWrangler
      // another file starts without steps
      key={file?.version ?? 0}
      aria-label={file?.name ?? "Sales"}
      sheets={file?.sheets ?? sales}
      fileName={file?.name ?? "sales.csv"}
      excel={downloadWranglerExcel}
      jsonView={MonacoJsonView}
      actions={() => (
        <>
          <span role="alert">{error}</span>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,text/csv"
            aria-label="CSV or Excel file"
            hidden
            onChange={(event) => {
              const [chosen] = event.target.files ?? []
              event.target.value = ""
              if (chosen) void open(chosen)
            }}
          />
          <Button onClick={() => inputRef.current?.click()}>Open file</Button>
        </>
      )}
    />
  )
}
