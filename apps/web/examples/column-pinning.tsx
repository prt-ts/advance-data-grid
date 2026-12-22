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

type ColumnPinning = DataGridState["columnPinning"]
type Side = "none" | "start" | "end"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 180,
  })),
]

const columnIds = ["id", ...sampleFields.map((field) => field.key)]
const headers: Record<string, string> = Object.fromEntries([
  ["id", "Order"],
  ...sampleFields.map((field) => [field.key, field.header]),
])

function sideOf(pinning: ColumnPinning, id: string): Side {
  if (pinning.start.includes(id)) return "start"
  if (pinning.end.includes(id)) return "end"
  return "none"
}

function pinTo(pinning: ColumnPinning, id: string, side: Side): ColumnPinning {
  const start = pinning.start.filter((entry) => entry !== id)
  const end = pinning.end.filter((entry) => entry !== id)
  if (side === "start") start.push(id)
  if (side === "end") end.unshift(id)
  return { start, end }
}

export function ColumnPinningExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [columnPinning, setColumnPinning] = useState<ColumnPinning>({
    start: ["id", "product"],
    end: ["status"],
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <fieldset className="flex flex-wrap gap-3 text-sm">
        <legend className="mb-2 font-medium">Pin columns</legend>
        {columnIds.map((id) => (
          <label key={id} className="flex items-center gap-2">
            {headers[id]}
            <select
              className="rounded-md border border-border bg-background px-2 py-1"
              value={sideOf(columnPinning, id)}
              onChange={(event) =>
                setColumnPinning((pinning) =>
                  pinTo(pinning, id, event.target.value as Side)
                )
              }
            >
              <option value="none">None</option>
              <option value="start">Start</option>
              <option value="end">End</option>
            </select>
          </label>
        ))}
      </fieldset>
      <DataGrid
        aria-label="Sample orders with pinned columns"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ columnPinning }}
        onColumnPinningChange={setColumnPinning}
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Pinning state: <code>{JSON.stringify(columnPinning)}</code>
      </p>
    </div>
  )
}
