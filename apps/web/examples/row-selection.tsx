"use client"

import {
  createRowSelectionColumn,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type RowSelectAllScope,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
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
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const controlClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"

export function RowSelectionExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  const [search, setSearch] = useState("")
  const [scope, setScope] = useState<RowSelectAllScope>("filtered")
  const [sortByPrice, setSortByPrice] = useState(false)

  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    enableRowSelection: true,
    rowSelectAllScope: scope,
    state: {
      columnFilters: search ? [{ id: "product", value: search }] : [],
      sorting: sortByPrice ? [{ id: "price", desc: true }] : [],
    },
  })
  const model = grid.getRowSelectionModel()
  const count = grid.getSelectedRowIds().length

  return (
    <div className="flex flex-col gap-3">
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
        <label className="flex flex-col gap-1">
          Header checkbox selects
          <select
            className={controlClass}
            value={scope}
            onChange={(event) =>
              setScope(event.target.value as RowSelectAllScope)
            }
          >
            <option value="filtered">All rows matching the filter</option>
            <option value="all">All rows</option>
          </select>
        </label>
        <label className="flex h-8 items-center gap-2">
          <input
            type="checkbox"
            checked={sortByPrice}
            onChange={(event) => setSortByPrice(event.target.checked)}
          />
          Sort by price
        </label>
        <button
          type="button"
          className={controlClass}
          onClick={() => grid.clearRowSelection()}
        >
          Clear selection
        </button>
      </div>
      <DataGridRoot
        grid={grid}
        aria-label="Sample orders"
        className="h-[440px]"
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {count.toLocaleString()} selected.{" "}
        {model.kind === "rows"
          ? `Rows: ${model.rowIds.slice(0, 5).join(", ")}${model.rowIds.length > 5 ? ", …" : ""}`
          : `All ${model.kind === "filtered" ? "matching the filter" : "rows"}, except ${model.exceptRowIds.length.toLocaleString()}`}
      </p>
    </div>
  )
}
