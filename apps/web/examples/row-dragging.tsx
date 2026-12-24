"use client"

import {
  applyRowMove,
  functionalUpdate,
  type DataGridColumnDef,
  type DataGridRowMove,
  type SortingState,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useState } from "react"

import {
  Button,
  Checkbox,
  Controls,
  DataGrid,
  InlineField,
  Muted,
  Note,
  Page,
  Strong,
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

export function RowDraggingExample() {
  const [rows, setRows] = useState(() => makeSampleRows(1_000))
  const [sorting, setSorting] = useState<SortingState>([])
  const [lastMove, setLastMove] = useState<DataGridRowMove | null>(null)
  const [animate, setAnimate] = useState(true)

  return (
    <Page>
      <Controls>
        <Muted>Last move:</Muted>
        <Strong aria-live="polite">
          {lastMove
            ? `${lastMove.rowId} from row ${lastMove.fromIndex + 1} to row ${lastMove.toIndex + 1}`
            : "none yet"}
        </Strong>
        <Button disabled={!sorting.length} onClick={() => setSorting([])}>
          Clear sort
        </Button>
        <InlineField>
          <Checkbox
            checked={animate}
            onChange={(event) => setAnimate(event.target.checked)}
          />
          Animate
        </InlineField>
      </Controls>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowDragging
        animate={animate}
        onRowMove={(move) => {
          setLastMove(move)
          setRows((old) => applyRowMove(old, move))
        }}
        state={{ sorting }}
        onSortingChange={(updater) =>
          setSorting((old) => functionalUpdate(updater, old))
        }
      />
      <Note>
        Drag a row by its handle: the preview carries the whole row and the
        other rows step aside to show where it will land. Hold it near the top
        or bottom edge to scroll. From the keyboard, focus a handle, press
        space, use the up and down arrows, then press space again (Escape puts
        it back). Rows can&apos;t be moved while the grid is sorted.
      </Note>
    </Page>
  )
}
