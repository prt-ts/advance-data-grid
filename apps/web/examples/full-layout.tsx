"use client"

import {
  applyRowMove,
  DataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useMemo, useState } from "react"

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
      enableFilterRow
      groupPanel
      quickSearch
      statusBar
      sidePanel={{ defaultOpenPanel: "columns" }}
    />
  )
}
