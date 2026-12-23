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
  { accessorKey: "discount", header: "Discount", dataType: "percent" },
]

export function PivotPanelExample() {
  const rows = useMemo(() => makeSampleRows(50_000), [])
  const [grouping, setGrouping] = useState<GroupingState>(["product"])
  const [pivot, setPivot] = useState<PivotState>({
    enabled: true,
    columns: ["status"],
    values: ["quantity"],
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Row groups: {grouping.join(", ") || "none"} · Column labels:{" "}
        {pivot.columns.join(", ") || "none"} · Values:{" "}
        {pivot.values.join(", ") || "none"}
      </p>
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
        sidePanel={{
          panels: ["pivot", "columns", "filters"],
          defaultOpenPanel: "pivot",
        }}
        className="min-h-80 flex-1"
      />
    </div>
  )
}
