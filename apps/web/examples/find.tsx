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
  Button,
  Controls,
  DataGrid,
  KeyEffect,
  KeyList,
  KeyName,
  KeyRow,
  Muted,
  Page,
} from "@/examples/ui"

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
    <Page>
      <KeyList>
        {keys.map(([key, effect]) => (
          <KeyRow key={key}>
            <KeyName>{key}</KeyName>
            <KeyEffect>{effect}</KeyEffect>
          </KeyRow>
        ))}
      </KeyList>
      <Controls>
        <Button onClick={() => setFind({ open: true, query: "Quiet Kettle" })}>
          Find “Quiet Kettle”
        </Button>
        <Muted>
          Find state: {find.open ? `open, “${find.query}”` : "closed"}
        </Muted>
      </Controls>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ find }}
        onFindChange={setFind}
      />
    </Page>
  )
}
