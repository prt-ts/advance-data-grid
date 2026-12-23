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
  ["Ctrl/Cmd+F", "open find (focus a cell first)"],
  ["Enter / Shift+Enter", "next or previous match"],
  ["Escape", "close find and return to the match"],
] as const

export function FindExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [find, setFind] = useState<DataGridState["find"]>({
    open: false,
    query: "",
  })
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
      <div className="flex items-center gap-2 text-sm">
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted"
          onClick={() => setFind({ open: true, query: "Quiet Kettle" })}
        >
          Find “Quiet Kettle”
        </button>
        <span className="text-muted-foreground">
          Find state: {find.open ? `open, “${find.query}”` : "closed"}
        </span>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ find }}
        onFindChange={setFind}
        className="min-h-80 flex-1"
      />
    </div>
  )
}
