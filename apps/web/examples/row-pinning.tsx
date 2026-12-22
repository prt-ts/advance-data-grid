"use client"

import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type RowPinningState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const pinButton =
  "rounded border border-border px-1.5 text-xs hover:bg-muted disabled:opacity-40"

const columns: DataGridColumnDef<SampleRow>[] = [
  {
    id: "pin",
    header: "Pin",
    size: 200,
    enableSorting: false,
    cell: ({ row }) => {
      const pinned = row.getIsPinned()
      return (
        <div className="flex gap-1">
          <button
            type="button"
            className={pinButton}
            aria-label={`Pin order ${row.id} to top`}
            disabled={pinned === "top"}
            onClick={() => row.pin("top")}
          >
            Top
          </button>
          <button
            type="button"
            className={pinButton}
            aria-label={`Pin order ${row.id} to bottom`}
            disabled={pinned === "bottom"}
            onClick={() => row.pin("bottom")}
          >
            Bottom
          </button>
          <button
            type="button"
            className={pinButton}
            aria-label={`Unpin order ${row.id}`}
            disabled={!pinned}
            onClick={() => row.pin(false)}
          >
            Unpin
          </button>
        </div>
      )
    },
  },
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

export function RowPinningExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [rowPinning, setRowPinning] = useState<RowPinningState>({
    top: [rows[0]!.id, rows[1]!.id],
    bottom: [rows[rows.length - 1]!.id],
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted disabled:opacity-50"
          disabled={!rowPinning.top.length && !rowPinning.bottom.length}
          onClick={() => setRowPinning({ top: [], bottom: [] })}
        >
          Unpin all
        </button>
      </div>
      <DataGrid
        aria-label="Sample orders with pinned rows"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ rowPinning }}
        onRowPinningChange={(updater) =>
          setRowPinning((old) => functionalUpdate(updater, old))
        }
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Pinned rows stay at the top or bottom while the rest scroll, and keep
        their place when you sort by clicking a header. Pinning state:{" "}
        <code>{JSON.stringify(rowPinning)}</code>
      </p>
    </div>
  )
}
