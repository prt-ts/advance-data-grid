"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridLayout,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState, useSyncExternalStore } from "react"

const storageKey = "advance-data-grid:saving-layout-example"
const savedEvent = "saving-layout-example:saved"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableGrouping: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(savedEvent, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(savedEvent, onChange)
  }
}

function writeLayout(json: string | null) {
  if (json === null) localStorage.removeItem(storageKey)
  else localStorage.setItem(storageKey, json)
  window.dispatchEvent(new Event(savedEvent))
}

function parseLayout(json: string | null): DataGridLayout | null {
  try {
    return json ? (JSON.parse(json) as DataGridLayout) : null
  } catch {
    return null
  }
}

export function SavingLayoutExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  // undefined on the server: the grid waits for local storage
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey),
    () => undefined
  )
  const [resets, setResets] = useState(0)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <p className="text-muted-foreground">
          Sort, filter, group, resize, move, pin or hide columns, then reload
          the page: the layout is saved to local storage as you go.
        </p>
        <button
          type="button"
          onClick={() => {
            writeLayout(null)
            setResets((count) => count + 1)
          }}
          className="h-8 rounded-md border border-border px-2"
        >
          Reset layout
        </button>
      </div>
      {stored === undefined ? (
        <div className="min-h-80 flex-1" />
      ) : (
        <DataGrid
          key={`layout-${resets}`}
          aria-label="Orders with a saved layout"
          groupPanel
          data={rows}
          columns={columns}
          getRowId={(row) => row.id}
          initialLayout={parseLayout(stored)}
          onLayoutChange={(layout) => writeLayout(JSON.stringify(layout))}
          className="min-h-80 flex-1"
        />
      )}
      <details className="shrink-0 text-sm">
        <summary className="cursor-pointer font-medium">
          Saved layout JSON
        </summary>
        <pre
          tabIndex={0}
          className="mt-2 max-h-48 overflow-auto rounded-lg border border-border bg-muted p-3 text-xs"
        >
          {stored
            ? JSON.stringify(parseLayout(stored), null, 2)
            : "Nothing saved yet."}
        </pre>
      </details>
    </div>
  )
}
