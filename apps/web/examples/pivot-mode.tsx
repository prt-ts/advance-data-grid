"use client"

import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type GroupingState,
  type PivotState,
} from "@prt-ts/advance-data-grid"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "status", header: "Status", dataType: "select", size: 170 },
  { accessorKey: "product", header: "Product", size: 150 },
  { accessorKey: "inStock", header: "In stock", dataType: "boolean" },
  { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
  {
    accessorKey: "discount",
    header: "Discount",
    dataType: "percent",
    aggregationFn: "mean",
  },
]

const fields = [
  { id: "status", label: "Status" },
  { id: "product", label: "Product" },
  { id: "inStock", label: "In stock" },
  { id: "orderedOn", label: "Ordered on" },
]

const valueFields = [
  { id: "quantity", label: "Quantity" },
  { id: "price", label: "Price" },
  { id: "discount", label: "Discount" },
]

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((item) => item !== id) : [...list, id]

function Choices({
  legend,
  options,
  chosen,
  onToggle,
}: {
  legend: string
  options: { id: string; label: string }[]
  chosen: string[]
  onToggle: (id: string) => void
}) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden className="text-muted-foreground">
        {legend}
      </span>
      {options.map((option) => (
        <label key={option.id} className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={chosen.includes(option.id)}
            onChange={() => onToggle(option.id)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}

export function PivotModeExample() {
  const rows = useMemo(() => makeSampleRows(50_000), [])
  const [grouping, setGrouping] = useState<GroupingState>(["product"])
  const [pivot, setPivot] = useState<PivotState>({
    enabled: true,
    columns: ["status"],
    values: ["quantity", "discount"],
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={pivot.enabled}
            onChange={(event) =>
              setPivot({ ...pivot, enabled: event.target.checked })
            }
          />
          Pivot Mode
        </label>
        <Choices
          legend="Row groups"
          options={fields}
          chosen={grouping}
          onToggle={(id) => setGrouping(toggle(grouping, id))}
        />
        <Choices
          legend="Pivot columns"
          options={fields}
          chosen={pivot.columns}
          onToggle={(id) =>
            setPivot({ ...pivot, columns: toggle(pivot.columns, id) })
          }
        />
        <Choices
          legend="Values"
          options={valueFields}
          chosen={pivot.values}
          onToggle={(id) =>
            setPivot({ ...pivot, values: toggle(pivot.values, id) })
          }
        />
      </div>
      <DataGrid
        aria-label="Order pivot"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ grouping, pivot }}
        onGroupingChange={(updater) =>
          setGrouping((old) => functionalUpdate(updater, old))
        }
        onPivotChange={(updater) =>
          setPivot((old) => functionalUpdate(updater, old))
        }
        className="min-h-80 flex-1"
      />
    </div>
  )
}
