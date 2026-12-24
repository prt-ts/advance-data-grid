"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { useMemo } from "react"

import { DataGrid } from "@/examples/ui"

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

type Month = (typeof months)[number]
type StoreSales = { id: string; store: string; city: string } & Record<
  Month,
  number
>

const cities = ["Lisbon", "Oslo", "Austin", "Osaka", "Lagos", "Lima", "Perth"]

function makeStores(count: number): StoreSales[] {
  let seed = 7
  const next = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: count }, (_, i) => {
    const row = {
      id: `s${i + 1}`,
      store: `Store ${String(i + 1).padStart(3, "0")}`,
      city: cities[i % cities.length]!,
    } as StoreSales
    for (const month of months) row[month] = Math.round(2_000 + next() * 8_000)
    return row
  })
}

const sum = (row: StoreSales, from: number) =>
  months.slice(from, from + 3).reduce((total, month) => total + row[month], 0)

const quarter = (index: number): DataGridColumnDef<StoreSales> => ({
  id: `q${index + 1}`,
  header: `Q${index + 1}`,
  collapsible: true,
  columns: [
    ...months
      .slice(index * 3, index * 3 + 3)
      .map((month): DataGridColumnDef<StoreSales> => ({
        accessorKey: month,
        header: month,
        dataType: "currency",
        size: 110,
        columnGroupShow: "expanded",
      })),
    {
      id: `q${index + 1}Total`,
      header: `Q${index + 1} total`,
      accessorFn: (row) => sum(row, index * 3),
      dataType: "currency",
      size: 130,
      columnGroupShow: "collapsed",
    },
  ],
})

const columns: DataGridColumnDef<StoreSales>[] = [
  {
    id: "location",
    header: "Location",
    columns: [
      { accessorKey: "store", header: "Store", size: 120 },
      { accessorKey: "city", header: "City", size: 110 },
    ],
  },
  {
    id: "h1",
    header: "First half",
    columns: [quarter(0), quarter(1)],
  },
  {
    id: "h2",
    header: "Second half",
    columns: [quarter(2), quarter(3)],
  },
  {
    id: "year",
    header: "Year",
    accessorFn: (row) => sum(row, 0) + sum(row, 3) + sum(row, 6) + sum(row, 9),
    dataType: "currency",
    size: 130,
  },
]

export function ColumnGroupsExample() {
  const rows = useMemo(() => makeStores(500), [])
  return (
    <DataGrid
      aria-label="Monthly sales by store"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      initialState={{
        columnPinning: { start: ["store", "city"], end: ["year"] },
      }}
    />
  )
}
