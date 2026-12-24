"use client"

import { Button, Text } from "@fluentui/react-components"
import {
  DataGrid,
  functionalUpdate,
  type SortingState,
} from "@prt-ts/advance-data-grid/fluent"
import { makeSampleRows, sampleFields } from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { orderColumns } from "@/examples/data/orders"

const headers = new Map<string, string>([
  ["id", "Order"],
  ...sampleFields.map((field) => [field.key, field.header] as const),
])

export function Sorting() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [sorting, setSorting] = useState<SortingState>([
    { id: "status", desc: false },
  ])
  const described = sorting.map(
    ({ id, desc }) =>
      `${headers.get(id) ?? id} ${desc ? "descending" : "ascending"}`
  )
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Text>Sorted by: {described.join(", then ") || "nothing"}</Text>
        <Button
          size="small"
          disabled={!sorting.length}
          onClick={() => setSorting([])}
        >
          Clear sort
        </Button>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={orderColumns}
        getRowId={(row) => row.id}
        state={{ sorting }}
        onSortingChange={(updater) =>
          setSorting((old) => functionalUpdate(updater, old))
        }
        style={{ flex: 1, minHeight: 320 }}
      />
    </>
  )
}
