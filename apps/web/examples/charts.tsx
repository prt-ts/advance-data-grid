"use client"

import {
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  DataGridStatusBar,
  useDataGrid,
  type CellSelectionState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { DataGridChart } from "@prt-ts/advance-data-grid/charts"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"

const charted = new Set(["product", "quantity", "price", "discount", "status"])

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 100 },
  ...sampleFields
    .filter((field) => charted.has(field.key))
    .map((field): DataGridColumnDef<SampleRow> => ({
      accessorKey: field.key,
      header: field.header,
      dataType: field.dataType,
      size: 140,
    })),
]

export function ChartsExample() {
  const rows = useMemo(() => makeSampleRows(5_000), [])
  const [cellSelection, setCellSelection] = useState<CellSelectionState>(() => [
    {
      anchorRowId: rows[0]!.id,
      anchorColumnId: "product",
      focusRowId: rows[7]!.id,
      focusColumnId: "quantity",
    },
  ])
  const [kept, setKept] = useState<CellSelectionState>()
  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    state: { cellSelection },
    onCellSelectionChange: setCellSelection,
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col">
        <DataGridRoot
          grid={grid}
          aria-label="Sample orders"
          className="min-h-60 flex-1"
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
        <DataGridStatusBar grid={grid} />
      </div>
      <div className="flex min-h-80 flex-col gap-2 lg:w-[28rem]">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setKept(kept ? undefined : cellSelection)}
          >
            {kept ? "Follow the selection" : "Keep this chart"}
          </Button>
          <span className="text-muted-foreground">
            {kept
              ? "Charting the kept Cell Range"
              : "Charting the selected Cell Range"}
          </span>
        </div>
        <DataGridChart
          grid={grid}
          cellSelection={kept}
          className="min-h-72 flex-1"
        />
      </div>
    </div>
  )
}
