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
  KeyEffect,
  KeyList,
  KeyName,
  KeyRow,
  Page,
  Text,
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
  ["Arrows", "one cell"],
  ["Tab / Shift+Tab", "into the grid, and out of it again"],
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
    <Page>
      <KeyList>
        {keys.map(([key, effect]) => (
          <KeyRow key={key}>
            <KeyName>{key}</KeyName>
            <KeyEffect>{effect}</KeyEffect>
          </KeyRow>
        ))}
      </KeyList>
      <Text aria-live="polite">
        Focused cell:{" "}
        {focused
          ? `order ${focused.anchorRowId}, column ${focused.anchorColumnId}`
          : "none yet (click a cell, or Tab into the grid and press Arrow Down)"}
      </Text>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ cellSelection }}
        onCellSelectionChange={setCellSelection}
      />
    </Page>
  )
}
