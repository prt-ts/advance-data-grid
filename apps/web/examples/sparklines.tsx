"use client"

import type { DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { useMemo } from "react"

import { DataGrid, sparklineCell } from "@/examples/ui"

interface Product {
  id: string
  product: string
  dailySales: number[]
  weeklyUnits: number[]
  monthlyRevenue: number[]
}

const series = (seed: number, length: number, scale: number) =>
  Array.from({ length }, (_, index) =>
    Math.round(
      scale *
        (1 +
          Math.sin(seed + index / 2) * 0.5 +
          ((seed * 7 + index * 13) % 10) / 20)
    )
  )

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "id", header: "SKU", size: 110 },
  { accessorKey: "product", header: "Product", size: 160 },
  {
    accessorKey: "dailySales",
    header: "Daily sales (line)",
    size: 200,
    dataType: "sparkline",
    cell: sparklineCell({ type: "line" }),
  },
  {
    accessorKey: "weeklyUnits",
    header: "Weekly units (bar)",
    size: 200,
    dataType: "sparkline",
    cell: sparklineCell({ type: "bar" }),
  },
  {
    accessorKey: "monthlyRevenue",
    header: "Monthly revenue (area)",
    size: 220,
    dataType: "sparkline",
    formatOptions: {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    },
    cell: sparklineCell({ type: "area" }),
  },
]

export function SparklinesExample() {
  const rows = useMemo(
    () =>
      Array.from({ length: 100_000 }, (_, index) => ({
        id: `P-${String(index + 1).padStart(6, "0")}`,
        product: `Product ${index + 1}`,
        dailySales: series(index, 30, 40),
        weeklyUnits: series(index + 3, 12, 200),
        monthlyRevenue: series(index + 5, 12, 10_000),
      })),
    []
  )
  return (
    <DataGrid
      aria-label="Product trends"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
    />
  )
}
