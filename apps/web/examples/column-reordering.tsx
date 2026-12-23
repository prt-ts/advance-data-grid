"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableReordering: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const columnLabels = [
  { id: "id", label: "Order" },
  ...sampleFields.map((field) => ({ id: field.key, label: field.header })),
]

export function ColumnReorderingExample() {
  const rows = useMemo(() => makeSampleRows(1_000), [])
  const [columnOrder, setColumnOrder] = useState<string[]>([])
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({})
  const [animate, setAnimate] = useState(true)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <legend className="mb-2 font-medium">Shown columns</legend>
        {columnLabels.map(({ id, label }) => (
          <label key={id} className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={columnVisibility[id] !== false}
              onChange={(event) =>
                setColumnVisibility((old) => ({
                  ...old,
                  [id]: event.target.checked,
                }))
              }
            />
            {label}
          </label>
        ))}
        <button
          type="button"
          className="rounded-md border px-2 py-1 hover:bg-muted"
          onClick={() => {
            setColumnOrder([])
            setColumnVisibility({})
          }}
        >
          Reset columns
        </button>
        <button
          type="button"
          className="rounded-md border px-2 py-1 hover:bg-muted"
          onClick={() =>
            setColumnOrder((old) => {
              const order = old.length
                ? old
                : columnLabels.map(({ id }) => id)
              // the locked Order column stays first
              return ["id", ...order.filter((id) => id !== "id").reverse()]
            })
          }
        >
          Reverse order
        </button>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={animate}
            onChange={(event) => setAnimate(event.target.checked)}
          />
          Animate
        </label>
      </fieldset>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        animate={animate}
        state={{ columnOrder, columnVisibility }}
        onColumnOrderChange={setColumnOrder}
        onColumnVisibilityChange={setColumnVisibility}
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Column order:{" "}
        <output>
          {columnOrder.length ? columnOrder.join(", ") : "as defined"}
        </output>
      </p>
    </div>
  )
}
