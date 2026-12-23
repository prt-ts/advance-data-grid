"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridSidePanelItem,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  sampleStatuses,
  type SampleRow,
  type SampleStatus,
} from "@workspace/sample-data"
import { InfoIcon } from "lucide-react"
import { useMemo, useState } from "react"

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
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-muted-foreground">Show statuses</legend>
        {sampleStatuses.map((status) => (
          <label key={status} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={chosen.includes(status)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...chosen, status]
                  : chosen.filter((value) => value !== status)
                column.setFilterValue(next.length ? next : undefined)
              }}
            />
            {status}
          </label>
        ))}
      </fieldset>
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
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 p-3">
          <dt className="text-muted-foreground">Rows shown</dt>
          <dd className="tabular-nums">
            {grid.getRowModel().rows.length.toLocaleString()}
          </dd>
          <dt className="text-muted-foreground">Columns shown</dt>
          <dd className="tabular-nums">
            {grid.getVisibleLeafColumns().length}
          </dd>
          <dt className="text-muted-foreground">Active filters</dt>
          <dd className="tabular-nums">
            {grid.atoms.columnFilters.get().length}
          </dd>
        </dl>
      ),
    },
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Open panel:{" "}
        <output className="font-medium">{openPanel ?? "none"}</output>
      </p>
      <DataGrid
        aria-label="Orders"
        className="min-h-80 flex-1"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        quickSearch
        sidePanel={{ panels, openPanel, onOpenPanelChange: setOpenPanel }}
      />
    </div>
  )
}
