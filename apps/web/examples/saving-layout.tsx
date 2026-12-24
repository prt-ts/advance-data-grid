"use client"

import {
  type DataGridColumnDef,
  type DataGridLayout,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState, useSyncExternalStore } from "react"

import {
  Button,
  Code,
  Controls,
  DataGrid,
  Details,
  Note,
  Page,
  Slot,
  Summary,
} from "@/examples/ui"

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
    <Page>
      <Controls>
        <Note>
          Sort, filter, group, resize, move, pin or hide columns, then reload
          the page: the layout is saved to local storage as you go.
        </Note>
        <Button
          onClick={() => {
            writeLayout(null)
            setResets((count) => count + 1)
          }}
        >
          Reset layout
        </Button>
      </Controls>
      {stored === undefined ? (
        <Slot />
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
        />
      )}
      <Details>
        <Summary>Saved layout JSON</Summary>
        <Code tabIndex={0}>
          {stored
            ? JSON.stringify(parseLayout(stored), null, 2)
            : "Nothing saved yet."}
        </Code>
      </Details>
    </Page>
  )
}
