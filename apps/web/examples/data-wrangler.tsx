"use client"

import {
  DataWrangler,
  parseCsv,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"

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

export function DataWranglerExample() {
  const sales = useMemo(() => makeMessySales(2_000), [])
  const [file, setFile] = useState<
    ReturnType<typeof parseCsv> & { name: string; version: number }
  >()
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <DataWrangler
      // another file starts without steps
      key={file?.version ?? 0}
      aria-label={file?.name ?? "Sales"}
      className="flex-1"
      data={file?.data ?? sales}
      columns={file?.columns}
      defaultSteps={file ? undefined : firstSteps}
      defaultCodeOpen
      actions={() => (
        <>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            aria-label="CSV file"
            className="hidden"
            onChange={async (event) => {
              const chosen = event.target.files?.[0]
              if (!chosen) return
              const parsed = parseCsv(await chosen.text())
              setFile((old) => ({
                ...parsed,
                name: chosen.name,
                version: (old?.version ?? 0) + 1,
              }))
            }}
          />
          <Button size="sm" onClick={() => inputRef.current?.click()}>
            Open CSV
          </Button>
        </>
      )}
    />
  )
}
