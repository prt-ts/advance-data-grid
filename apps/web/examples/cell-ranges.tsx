"use client"

import {
  type CellSelectionState,
  type DataGridColumnDef,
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
  Fill,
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
        <Button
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
        <Button onClick={() => setCellSelection([])}>Clear</Button>
        <Button
          aria-pressed={headerSelects}
          onClick={() => setHeaderSelects(!headerSelects)}
        >
          Header click selects the column
        </Button>
        <Muted>
          {cellSelection.length} Cell Range
          {cellSelection.length === 1 ? "" : "s"} in state
        </Muted>
      </Controls>
      <Fill>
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
        />
      </Fill>
    </Page>
  )
}
