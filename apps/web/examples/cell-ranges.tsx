"use client"

import {
  DataGrid,
  type CellSelectionState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const keys = [
  ["Drag", "select a Cell Range; past the edge to scroll"],
  ["Shift+click / Shift+arrows", "extend the range from the Focused Cell"],
  ["Ctrl/Cmd+click or drag", "add another Cell Range"],
  ["Shift+Ctrl+arrows", "extend to the edge of the filled cells"],
  [
    "Ctrl+Space",
    "select or unselect the whole column; also in the column menu",
  ],
] as const

export function CellRangesExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [cellSelection, setCellSelection] = useState<CellSelectionState>([])
  const [headerSelects, setHeaderSelects] = useState(false)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {keys.map(([key, effect]) => (
          <div key={key} className="contents">
            <dt className="font-medium">{key}</dt>
            <dd className="text-muted-foreground">{effect}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setCellSelection([
              {
                anchorRowId: rows[0]!.id,
                anchorColumnId: "quantity",
                focusRowId: rows[9]!.id,
                focusColumnId: "price",
              },
            ])
          }
        >
          Select quantity and price of the first 10 orders
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCellSelection([])}
        >
          Clear
        </Button>
        <Button
          variant={headerSelects ? "default" : "outline"}
          size="sm"
          aria-pressed={headerSelects}
          onClick={() => setHeaderSelects(!headerSelects)}
        >
          Header click selects the column
        </Button>
        <span className="text-muted-foreground">
          {cellSelection.length} Cell Range
          {cellSelection.length === 1 ? "" : "s"} in state
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <DataGrid
          aria-label="Sample orders"
          data={rows}
          columns={columns}
          getRowId={(row) => row.id}
          initialState={{ columnPinning: { start: ["id"], end: [] } }}
          state={{ cellSelection }}
          onCellSelectionChange={setCellSelection}
          enableColumnSelection={headerSelects}
          statusBar
          className="min-h-80 flex-1"
        />
      </div>
    </div>
  )
}
