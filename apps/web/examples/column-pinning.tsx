"use client"

import {
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  DataGrid,
  FieldGroup,
  InlineField,
  Legend,
  Note,
  Page,
  Select,
} from "@/examples/ui"

type ColumnPinning = DataGridState["columnPinning"]
type Side = "none" | "start" | "end"

const columns: DataGridColumnDef<SampleRow>[] = [
  // Always first after the tick boxes: users can't move or unpin it.
  { accessorKey: "id", header: "Order", size: 110, fixed: "start" },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 180,
  })),
]

const columnIds = sampleFields.map((field) => field.key)
const headers: Record<string, string> = Object.fromEntries(
  sampleFields.map((field) => [field.key, field.header])
)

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
    start: ["product"],
    end: ["status"],
  })

  return (
    <Page>
      <FieldGroup>
        <Legend>Pin columns</Legend>
        {columnIds.map((id) => (
          <InlineField key={id}>
            {headers[id]}
            <Select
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
            </Select>
          </InlineField>
        ))}
      </FieldGroup>
      <DataGrid
        aria-label="Sample orders with pinned columns"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowSelection
        state={{ columnPinning }}
        onColumnPinningChange={setColumnPinning}
      />
      <Note>
        Pinning state: <code>{JSON.stringify(columnPinning)}</code>
      </Note>
    </Page>
  )
}
