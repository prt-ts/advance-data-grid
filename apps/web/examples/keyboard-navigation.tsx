"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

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
  ["Arrows", "one cell"],
  ["Tab / Shift+Tab", "along the row, out of the grid at its ends"],
  ["Home / End", "start or end of the row"],
  ["Ctrl+Home / Ctrl+End", "first or last cell"],
  ["Page Up / Page Down", "one page of rows"],
  ["Ctrl+arrows", "edge of the filled cells"],
] as const

export function KeyboardNavigationExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [cellSelection, setCellSelection] = useState<
    DataGridState["cellSelection"]
  >([])
  const focused = cellSelection.at(-1)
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
      <p className="text-sm" aria-live="polite">
        Focused cell:{" "}
        {focused
          ? `order ${focused.anchorRowId}, column ${focused.anchorColumnId}`
          : "none yet (Tab into the grid or click a cell)"}
      </p>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ cellSelection }}
        onCellSelectionChange={setCellSelection}
        className="min-h-80 flex-1"
      />
    </div>
  )
}
