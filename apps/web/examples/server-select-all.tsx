"use client"

import {
  createInMemoryDataSource,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Code,
  Controls,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  Field,
  FillSection,
  Heading,
  Input,
  Note,
  SidePane,
  SplitPage,
  Text,
  useDataGrid,
  useRowSelectionColumn,
} from "@/examples/ui"

const dataColumns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

export function ServerSelectAllExample() {
  const selectionColumn = useRowSelectionColumn<SampleRow>()
  const columns = useMemo(
    () => [selectionColumn, ...dataColumns],
    [selectionColumn]
  )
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
    <SplitPage>
      <FillSection aria-label="Orders">
        <Controls>
          <Field>
            Product contains
            <Input
              value={search}
              placeholder="e.g. Lamp"
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Note>
            Click the header checkbox to select the loaded rows or every row
            matching the filter.
          </Note>
        </Controls>
        <DataGridRoot grid={grid} aria-label="Orders from the server">
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </FillSection>
      <SidePane aria-label="Selection sent to the server">
        <Heading>Selection sent to the server</Heading>
        <Text aria-live="polite">
          {count === undefined
            ? "Counting…"
            : `${count.toLocaleString()} selected`}
          {model.kind === "rows" ? "" : " (all matching the filter)"}
        </Text>
        <Code>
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
        </Code>
      </SidePane>
    </SplitPage>
  )
}
