"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import type { DataGridSidePanelItem } from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  sampleStatuses,
  type SampleRow,
  type SampleStatus,
} from "@workspace/sample-data"
import { InfoIcon } from "lucide-react"
import { useMemo, useState } from "react"

import {
  Checkbox,
  DataGrid,
  FactName,
  FactValue,
  Facts,
  FieldGroup,
  InlineField,
  Legend,
  Note,
  Page,
  Strong,
} from "@/examples/ui"

// Status declares its own filter UI; the header popup and the filters panel both show it.
const statusColumn: DataGridColumnDef<SampleRow> = {
  accessorKey: "status",
  header: "Status",
  dataType: "select",
  size: 150,
  filterFn: (row, id, value: SampleStatus[]) =>
    value.includes(row.getValue(id)),
  filterUI: ({ column }) => {
    const chosen = (column.getFilterValue() as SampleStatus[] | undefined) ?? []
    return (
      <FieldGroup>
        <Legend>Show statuses</Legend>
        {sampleStatuses.map((status) => (
          <InlineField key={status}>
            <Checkbox
              checked={chosen.includes(status)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...chosen, status]
                  : chosen.filter((value) => value !== status)
                column.setFilterValue(next.length ? next : undefined)
              }}
            />
            {status}
          </InlineField>
        ))}
      </FieldGroup>
    )
  },
}

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableHiding: false },
  ...sampleFields
    .filter((field) => field.key !== "status")
    .map((field): DataGridColumnDef<SampleRow> => ({
      accessorKey: field.key,
      header: field.header,
      dataType: field.dataType,
      size: field.dataType === "datetime" ? 200 : 140,
    })),
  statusColumn,
]

export function SidePanelExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  const [openPanel, setOpenPanel] = useState<string | null>("columns")
  const panels: DataGridSidePanelItem<SampleRow>[] = [
    "columns",
    "filters",
    {
      id: "about",
      label: "About this view",
      icon: <InfoIcon />,
      content: ({ grid }) => (
        <Facts>
          <FactName>Rows shown</FactName>
          <FactValue>
            {grid.getRowModel().rows.length.toLocaleString()}
          </FactValue>
          <FactName>Columns shown</FactName>
          <FactValue>{grid.getVisibleLeafColumns().length}</FactValue>
          <FactName>Active filters</FactName>
          <FactValue>{grid.atoms.columnFilters.get().length}</FactValue>
        </Facts>
      ),
    },
  ]

  return (
    <Page>
      <Note>
        Open panel: <Strong>{openPanel ?? "none"}</Strong>
      </Note>
      <DataGrid
        aria-label="Orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        quickSearch
        sidePanel={{ panels, openPanel, onOpenPanelChange: setOpenPanel }}
      />
    </Page>
  )
}
