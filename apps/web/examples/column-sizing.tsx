"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridDensity,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableResizing: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: 150,
    minSize: 80,
    maxSize: 400,
  })),
]

const densities: DataGridDensity[] = ["compact", "normal", "comfortable"]

export function ColumnSizingExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  const [density, setDensity] = useState<DataGridDensity>("normal")
  const [columnSizing, setColumnSizing] = useState<
    DataGridState["columnSizing"]
  >({})

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-6 text-sm">
        <fieldset className="flex items-center gap-3">
          <legend className="sr-only">Density</legend>
          <span className="font-medium">Density</span>
          {densities.map((option) => (
            <label key={option} className="flex items-center gap-1.5">
              <input
                type="radio"
                name="density"
                value={option}
                checked={density === option}
                onChange={() => setDensity(option)}
              />
              <span className="capitalize">{option}</span>
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          className="rounded-md border border-border px-3 py-1 hover:bg-muted"
          onClick={() => setColumnSizing({})}
        >
          Reset widths
        </button>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        density={density}
        state={{ columnSizing }}
        onColumnSizingChange={setColumnSizing}
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Drag a header edge to resize (Order is fixed), double-click it to fit
        the column to what is on screen.
      </p>
      <output
        aria-label="Column widths"
        className="block rounded-md bg-muted p-3 font-mono text-xs"
      >
        {JSON.stringify(columnSizing)}
      </output>
    </div>
  )
}
