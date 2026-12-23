"use client"

import {
  DataGrid,
  type ColumnFiltersState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useEffect, useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  {
    id: "customer",
    header: "Customer",
    accessorFn: (row) => `Customer ${row.id.slice(-3)}`,
    size: 200,
    skeleton: "avatar",
  },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

type Dataset = "orders" | "none"

export function LoadingAndEmptyStatesExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
  const [dataset, setDataset] = useState<Dataset>("orders")
  const [loading, setLoading] = useState(true)
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const search = (columnFilters.find((filter) => filter.id === "product")
    ?.value ?? "") as string

  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLoading(false), 1500)
    return () => clearTimeout(timer)
  }, [loading])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <button
          type="button"
          className="rounded-md border border-border bg-background px-3 py-1.5 hover:bg-muted"
          onClick={() => setLoading(true)}
        >
          Reload
        </button>
        <label className="flex flex-col gap-1">
          Data
          <select
            className="rounded-md border border-border bg-background px-2 py-1"
            value={dataset}
            onChange={(event) => setDataset(event.target.value as Dataset)}
          >
            <option value="orders">1,000 orders</option>
            <option value="none">No orders</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Product contains
          <input
            className="rounded-md border border-border bg-background px-2 py-1"
            value={search}
            placeholder="Try “zzz”"
            onChange={(event) =>
              setColumnFilters(
                event.target.value
                  ? [{ id: "product", value: event.target.value }]
                  : []
              )
            }
          />
        </label>
      </div>
      <DataGrid
        aria-label="Orders that load, filter and empty"
        data={dataset === "orders" ? rows : []}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
        initialState={{ columnPinning: { start: ["id"], end: ["status"] } }}
        className="min-h-80 flex-1"
      />
    </div>
  )
}
