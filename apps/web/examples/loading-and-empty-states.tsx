"use client"

import {
  type ColumnFiltersState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useEffect, useMemo, useState } from "react"

import {
  Button,
  Controls,
  DataGrid,
  Field,
  Input,
  Page,
  Select,
} from "@/examples/ui"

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
    <Page>
      <Controls>
        <Button onClick={() => setLoading(true)}>Reload</Button>
        <Field>
          Data
          <Select
            value={dataset}
            onChange={(event) => setDataset(event.target.value as Dataset)}
          >
            <option value="orders">1,000 orders</option>
            <option value="none">No orders</option>
          </Select>
        </Field>
        <Field>
          Product contains
          <Input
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
        </Field>
      </Controls>
      <DataGrid
        aria-label="Orders that load, filter and empty"
        data={dataset === "orders" ? rows : []}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        state={{ columnFilters }}
        onColumnFiltersChange={setColumnFilters}
        initialState={{ columnPinning: { start: ["id"], end: ["status"] } }}
      />
    </Page>
  )
}
