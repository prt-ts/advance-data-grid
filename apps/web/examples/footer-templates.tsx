"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo } from "react"

import { Button, DataGrid, Strong } from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

const number = new Intl.NumberFormat("en-US")

export function FooterTemplatesExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
  return (
    <DataGrid
      aria-label="Orders with a custom footer"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      enablePagination
      initialState={{ pagination: { pageIndex: 0, pageSize: 50 } }}
      enableRowSelection
      quickSearch
      statusBar={({ grid, rows, parts }) => {
        const ticked = grid.getSelectedRowIds().length
        return (
          <>
            {rows ? (
              <span>
                <Strong>{number.format(rows.shown)}</Strong> orders
                {rows.shown < rows.total
                  ? ` found in ${number.format(rows.total)}`
                  : null}
              </span>
            ) : null}
            {ticked ? (
              <Button onClick={() => grid.clearRowSelection()}>
                Clear {number.format(ticked)} ticked
              </Button>
            ) : null}
            {parts.figures}
          </>
        )
      }}
      pagination={({ grid, pageIndex, pageCount, parts }) => (
        <>
          <Button
            disabled={!grid.getCanPreviousPage()}
            onClick={() => grid.previousPage()}
          >
            Newer orders
          </Button>
          <span aria-live="polite">
            Page {number.format(pageIndex + 1)} of {number.format(pageCount)}
          </span>
          <Button
            disabled={!grid.getCanNextPage()}
            onClick={() => grid.nextPage()}
          >
            Older orders
          </Button>
          {parts.pageSize}
        </>
      )}
    />
  )
}
