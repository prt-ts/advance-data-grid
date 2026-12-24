"use client"

import {
  functionalUpdate,
  type DataGridColumnDef,
  type RowPinningState,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Button,
  CellButtons,
  Controls,
  DataGrid,
  Note,
  Page,
  SmallButton,
} from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  {
    id: "pin",
    header: "Pin",
    size: 200,
    enableSorting: false,
    cell: ({ row }) => {
      const pinned = row.getIsPinned()
      return (
        <CellButtons>
          <SmallButton
            aria-label={`Pin order ${row.id} to top`}
            disabled={pinned === "top"}
            onClick={() => row.pin("top")}
          >
            Top
          </SmallButton>
          <SmallButton
            aria-label={`Pin order ${row.id} to bottom`}
            disabled={pinned === "bottom"}
            onClick={() => row.pin("bottom")}
          >
            Bottom
          </SmallButton>
          <SmallButton
            aria-label={`Unpin order ${row.id}`}
            disabled={!pinned}
            onClick={() => row.pin(false)}
          >
            Unpin
          </SmallButton>
        </CellButtons>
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
    <Page>
      <Controls>
        <Button
          disabled={!rowPinning.top.length && !rowPinning.bottom.length}
          onClick={() => setRowPinning({ top: [], bottom: [] })}
        >
          Unpin all
        </Button>
      </Controls>
      <DataGrid
        aria-label="Sample orders with pinned rows"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ rowPinning }}
        onRowPinningChange={(updater) =>
          setRowPinning((old) => functionalUpdate(updater, old))
        }
      />
      <Note>
        Pinned rows stay at the top or bottom while the rest scroll, and keep
        their place when you sort by clicking a header. Pinning state:{" "}
        <code>{JSON.stringify(rowPinning)}</code>
      </Note>
    </Page>
  )
}
