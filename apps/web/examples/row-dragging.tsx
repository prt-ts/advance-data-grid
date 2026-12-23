"use client"

import {
  applyRowMove,
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type DataGridRowMove,
  type SortingState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useState } from "react"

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
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">Last move:</span>
        <output aria-live="polite" className="font-medium">
          {lastMove
            ? `${lastMove.rowId} from row ${lastMove.fromIndex + 1} to row ${lastMove.toIndex + 1}`
            : "none yet"}
        </output>
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted disabled:opacity-50"
          disabled={!sorting.length}
          onClick={() => setSorting([])}
        >
          Clear sort
        </button>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={animate}
            onChange={(event) => setAnimate(event.target.checked)}
          />
          Animate
        </label>
      </div>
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
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Drag a row by its handle: the preview carries the whole row and the
        other rows step aside to show where it will land. Hold it near the top
        or bottom edge to scroll. From the keyboard, focus a handle, press space,
        use the up and down arrows, then press space again (Escape puts it
        back). Rows can&apos;t be moved while the grid is sorted; sort and clear
        the sort to see rows glide to their places.
      </p>
    </div>
  )
}
