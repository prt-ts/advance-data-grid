"use client"

import type {
  DataGridColumnDef,
  RowSelectAllScope,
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
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  Field,
  Input,
  Note,
  Page,
  Select,
  useDataGrid,
  useRowSelectionColumn,
} from "@/examples/ui"

const dataColumns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

export function RowSelectionExample() {
  const selectionColumn = useRowSelectionColumn<SampleRow>()
  const columns = useMemo(
    () => [selectionColumn, ...dataColumns],
    [selectionColumn]
  )
  const rows = useMemo(() => makeSampleRows(10_000), [])
  const [search, setSearch] = useState("")
  const [scope, setScope] = useState<RowSelectAllScope>("filtered")

  const grid = useDataGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    enableRowSelection: true,
    rowSelectAllScope: scope,
    state: {
      columnFilters: search ? [{ id: "product", value: search }] : [],
    },
  })
  const model = grid.getRowSelectionModel()
  const count = grid.getSelectedRowIds().length

  return (
    <Page>
      <Controls>
        <Field>
          Product contains
          <Input
            value={search}
            placeholder="e.g. Lamp"
            onChange={(event) => setSearch(event.target.value)}
          />
        </Field>
        <Field>
          Header checkbox selects
          <Select
            value={scope}
            onChange={(event) =>
              setScope(event.target.value as RowSelectAllScope)
            }
          >
            <option value="filtered">All rows matching the filter</option>
            <option value="all">All rows</option>
          </Select>
        </Field>
        <Button onClick={() => grid.clearRowSelection()}>
          Clear selection
        </Button>
      </Controls>
      <DataGridRoot grid={grid} aria-label="Sample orders">
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <Note aria-live="polite">
        {count.toLocaleString()} selected.{" "}
        {model.kind === "rows"
          ? `Rows: ${model.rowIds.slice(0, 5).join(", ")}${model.rowIds.length > 5 ? ", …" : ""}`
          : `All ${model.kind === "filtered" ? "matching the filter" : "rows"}, except ${model.exceptRowIds.length.toLocaleString()}`}
      </Note>
    </Page>
  )
}
