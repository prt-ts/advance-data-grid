"use client"

import {
  DataGrid,
  functionalUpdate,
  type AggregationFnRegistry,
  type ColumnAggregationState,
  type DataGridColumnDef,
  type GrandTotalRowPosition,
  type GroupingState,
} from "@prt-ts/advance-data-grid"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

const quantityOf = (rows: ReadonlyArray<{ original: SampleRow }>) =>
  rows.reduce((total, row) => total + row.original.quantity, 0)

// price weighted by quantity; subgroups merge their averages by their quantities
const aggregationFns: AggregationFnRegistry = {
  weightedPrice: {
    label: "Weighted average",
    aggregate: ({ rows }) => {
      const quantity = quantityOf(rows)
      const total = rows.reduce(
        (sum, row) =>
          sum +
          (row.original as SampleRow).price *
            (row.original as SampleRow).quantity,
        0
      )
      return quantity ? total / quantity : undefined
    },
    merge: ({ subRows, subRowResults }) => {
      let quantity = 0
      let total = 0
      subRows.forEach((subRow, i) => {
        const weight = quantityOf(
          subRow.getLeafRows().filter((row) => row.subRows.length === 0)
        )
        quantity += weight
        total += ((subRowResults[i] as number | undefined) ?? 0) * weight
      })
      return quantity ? total / quantity : undefined
    },
  },
}

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "status", header: "Status", dataType: "select", size: 170 },
  { accessorKey: "product", header: "Product", size: 150 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    aggregationFn: "weightedPrice",
  },
  {
    accessorKey: "discount",
    header: "Discount",
    dataType: "percent",
    aggregationFn: "mean",
  },
  {
    accessorKey: "orderedOn",
    header: "Ordered on",
    dataType: "date",
    aggregationFn: "max",
    size: 150,
  },
  { accessorKey: "inStock", header: "In stock", dataType: "boolean" },
]

const totalPositions: {
  value: GrandTotalRowPosition | "none"
  label: string
}[] = [
  { value: "bottom", label: "Bottom" },
  { value: "top", label: "Top" },
  { value: "none", label: "None" },
]

export function AggregationsExample() {
  const rows = useMemo(() => makeSampleRows(50_000), [])
  const [grouping, setGrouping] = useState<GroupingState>(["status", "product"])
  const [columnAggregation, setColumnAggregation] =
    useState<ColumnAggregationState>({})
  const [total, setTotal] = useState<GrandTotalRowPosition | "none">("bottom")
  const chosen = Object.entries(columnAggregation)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">Grand-total row</span>
          <select
            className="rounded-md border border-border bg-background px-2 py-1"
            value={total}
            onChange={(event) =>
              setTotal(event.target.value as GrandTotalRowPosition | "none")
            }
          >
            {totalPositions.map((position) => (
              <option key={position.value} value={position.value}>
                {position.label}
              </option>
            ))}
          </select>
        </label>
        <span className="text-muted-foreground">
          Chosen in the column menu:
        </span>
        <output aria-live="polite" className="font-medium">
          {chosen.length
            ? chosen.map(([id, name]) => `${id}: ${name ?? "none"}`).join(", ")
            : "nothing yet"}
        </output>
        {chosen.length ? (
          <button
            type="button"
            onClick={() => setColumnAggregation({})}
            className="h-8 rounded-md border border-border px-2"
          >
            Reset Aggregations
          </button>
        ) : null}
      </div>
      <DataGrid
        aria-label="Order totals"
        groupPanel
        data={rows}
        columns={columns}
        aggregationFns={aggregationFns}
        grandTotalRow={total === "none" ? false : total}
        getRowId={(row) => row.id}
        state={{ grouping, columnAggregation }}
        onGroupingChange={(updater) =>
          setGrouping((old) => functionalUpdate(updater, old))
        }
        onColumnAggregationChange={(updater) =>
          setColumnAggregation((old) => functionalUpdate(updater, old))
        }
        className="min-h-80 flex-1"
      />
    </div>
  )
}
