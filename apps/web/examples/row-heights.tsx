"use client"

import {
  type DataGridColumnDef,
  type DataGridRowHeight,
} from "@prt-ts/advance-data-grid/headless"
import { useMemo, useState } from "react"

import {
  DataGrid,
  FieldGroup,
  InlineField,
  Legend,
  Page,
  Radio,
} from "@/examples/ui"

interface Note {
  id: string
  title: string
  priority: "High" | "Normal"
  body: string
}

const sentences = [
  "Call the supplier about the late delivery.",
  "Shelf B is nearly empty and needs restocking before the weekend rush.",
  "Customer asked whether the lamp comes in green; check with the warehouse and reply by Friday, then update the catalogue entry so the next person does not have to ask again.",
  "Done.",
  "Prices change on the first of the month, so every open quote must be re-sent with the new figures and a short note explaining the change.",
]

const columns: DataGridColumnDef<Note>[] = [
  { accessorKey: "id", header: "Note", size: 90 },
  { accessorKey: "title", header: "Title", size: 160 },
  { accessorKey: "priority", header: "Priority", size: 100 },
  {
    accessorKey: "body",
    header: "Body",
    size: 360,
    wrapText: true,
    editable: true,
    cellEditor: "longText",
  },
]

const modes = {
  fixed: { label: "Fixed (36px)", rowHeight: 36 },
  perRow: {
    label: "Per row (high priority is taller)",
    rowHeight: (row) => (row.original.priority === "High" ? 72 : 36),
  },
  measured: { label: "Measured from content", rowHeight: "auto" },
} satisfies Record<
  string,
  { label: string; rowHeight: DataGridRowHeight<Note> }
>

type Mode = keyof typeof modes

export function RowHeightsExample() {
  const [mode, setMode] = useState<Mode>("measured")
  const rows = useMemo(
    () =>
      Array.from({ length: 10_000 }, (_, n): Note => ({
        id: `N-${n + 1}`,
        title: `Note ${n + 1}`,
        priority: n % 4 === 0 ? "High" : "Normal",
        body: sentences
          .slice(0, (n % sentences.length) + 1)
          .reverse()
          .join(" "),
      })),
    []
  )
  return (
    <Page>
      <FieldGroup>
        <Legend>Row height</Legend>
        {(Object.keys(modes) as Mode[]).map((key) => (
          <InlineField key={key}>
            <Radio
              name="row-height"
              value={key}
              checked={mode === key}
              onChange={() => setMode(key)}
            />
            {modes[key].label}
          </InlineField>
        ))}
      </FieldGroup>
      <DataGrid
        aria-label="Notes"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        rowHeight={modes[mode].rowHeight}
        editOwnership="uncontrolled"
      />
    </Page>
  )
}
