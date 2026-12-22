"use client"

import {
  DataGrid,
  type ColumnMenuTrigger,
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  {
    accessorKey: "id",
    header: "Order",
    size: 110,
    enableSorting: false,
    columnMenuTrigger: "none",
  },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const triggers: { value: ColumnMenuTrigger; label: string }[] = [
  { value: "both", label: "⋮ button and right-click" },
  { value: "button", label: "⋮ button" },
  { value: "contextmenu", label: "Right-click" },
  { value: "none", label: "No menu" },
]

export function ColumnMenuExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  const [trigger, setTrigger] = useState<ColumnMenuTrigger>("both")
  const [columnVisibility, setColumnVisibility] = useState<
    DataGridState["columnVisibility"]
  >({})
  const [lastAction, setLastAction] = useState("none yet")
  const hidden = Object.entries(columnVisibility)
    .filter(([, visible]) => !visible)
    .map(([id]) => id)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">Open the menu from</span>
          <select
            className="rounded-md border border-border bg-background px-2 py-1"
            value={trigger}
            onChange={(event) =>
              setTrigger(event.target.value as ColumnMenuTrigger)
            }
          >
            {triggers.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted disabled:opacity-50"
          disabled={hidden.length === 0}
          onClick={() => setColumnVisibility({})}
        >
          Show hidden columns ({hidden.length})
        </button>
        <span className="text-muted-foreground">Custom item:</span>
        <output aria-live="polite" className="font-medium">
          {lastAction}
        </output>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        columnMenuTrigger={trigger}
        initialState={{ columnPinning: { start: ["id"], end: [] } }}
        state={{ columnVisibility }}
        onColumnVisibilityChange={setColumnVisibility}
        columnMenuItems={(items, { column }) => [
          ...items,
          {
            id: "showValues",
            label: "Show first value",
            group: "custom",
            onSelect: () =>
              setLastAction(
                `${column.id} = ${String(rows[0]?.[column.id as keyof SampleRow])}`
              ),
          },
        ]}
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Hover a header for its ⋮ button, or right-click it. From the keyboard,
        focus a header and press Shift+F10, the Menu key or Alt+Down. The menu
        sorts, pins, auto-sizes and hides columns; the last item is added by
        this page through <code>columnMenuItems</code>. The Order column has no
        menu.
      </p>
    </div>
  )
}
