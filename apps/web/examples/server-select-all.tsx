"use client"

import {
  createRowSelectionColumn,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  useDataGrid,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  createRowSelectionColumn<SampleRow>(),
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

const controlClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"

export function ServerSelectAllExample() {
  const rows = useMemo(() => makeSampleRows(200_000), [])
  const dataSource = useMemo(
    () =>
      createInMemoryDataSource(rows, {
        delay: 300,
        filterTypes: { updatedAt: "datetime" },
      }),
    [rows]
  )
  const [search, setSearch] = useState("")

  const grid = useDataGrid({
    columns,
    dataSource,
    getRowId: (row) => row.id,
    enableRowSelection: true,
    state: {
      columnFilters: search ? [{ id: "product", value: search }] : [],
    },
  })
  const model = grid.getRowSelectionModel()
  const total = grid.getServerTotalRowCount()
  const count =
    model.kind === "rows"
      ? model.rowIds.length
      : total === undefined
        ? undefined
        : total - model.exceptRowIds.length

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <label className="flex flex-col gap-1">
            Product contains
            <input
              className={controlClass}
              value={search}
              placeholder="e.g. Lamp"
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <p className="text-muted-foreground">
            Click the header checkbox to select the loaded rows or every row
            matching the filter.
          </p>
        </div>
        <DataGridRoot
          grid={grid}
          aria-label="Orders from the server"
          className="min-h-80 flex-1"
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </div>
      <section
        aria-label="Selection sent to the server"
        className="flex w-full flex-col gap-2 text-sm lg:w-80"
      >
        <h2 className="font-medium">Selection sent to the server</h2>
        <p aria-live="polite">
          {count === undefined
            ? "Counting…"
            : `${count.toLocaleString()} selected`}
          {model.kind === "rows" ? "" : " (all matching the filter)"}
        </p>
        <pre className="overflow-auto rounded-md border border-border p-2 font-mono text-xs">
          {JSON.stringify(
            model.kind === "rows"
              ? {
                  kind: model.kind,
                  rowIds:
                    model.rowIds.length > 20
                      ? [...model.rowIds.slice(0, 20), "…"]
                      : model.rowIds,
                }
              : model,
            null,
            2
          )}
        </pre>
      </section>
    </div>
  )
}
