"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { useMemo } from "react"

interface SalesLine {
  id: string
  region: string
  city: string
  product: string
  quarter: string
  amount: number
  isSubtotal: boolean
}

const regions = ["North", "South", "East", "West"]
const cities = ["Avon", "Brook", "Cedar", "Dale", "Elm"]
const products = ["Lamp", "Chair", "Desk", "Shelf"]
const quarters = ["Q1", "Q2", "Q3", "Q4"]

function makeSalesLines() {
  const lines: SalesLine[] = []
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647)
  for (const region of regions) {
    for (let c = 0; c < 25; c++) {
      const city = `${cities[c % cities.length]} ${Math.floor(c / cities.length) + 1}`
      let total = 0
      for (const product of products) {
        for (const quarter of quarters) {
          const amount = next() % 5000
          total += amount
          lines.push({
            id: String(lines.length),
            region,
            city,
            product,
            quarter,
            amount,
            isSubtotal: false,
          })
        }
      }
      lines.push({
        id: String(lines.length),
        region,
        city,
        product: `${city} subtotal`,
        quarter: "",
        amount: total,
        isSubtotal: true,
      })
    }
  }
  return lines
}

const columns: DataGridColumnDef<SalesLine>[] = [
  { accessorKey: "region", header: "Region", spanRows: true, size: 120 },
  { accessorKey: "city", header: "City", spanRows: true, size: 120 },
  {
    accessorKey: "product",
    header: "Product",
    spanRows: ({ row }) => !row.original.isSubtotal,
    spanColumns: ({ row }) => (row.original.isSubtotal ? 2 : 1),
    size: 140,
  },
  { accessorKey: "quarter", header: "Quarter", size: 100 },
  { accessorKey: "amount", header: "Amount", dataType: "currency", size: 140 },
]

export function MergedCellsExample() {
  const lines = useMemo(() => makeSalesLines(), [])
  return (
    <DataGrid
      aria-label="Sales by region"
      data={lines}
      columns={columns}
      getRowId={(line) => line.id}
      className="h-[480px]"
    />
  )
}
