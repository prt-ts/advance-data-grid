"use client"

import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type MultiSortModifier,
  type SortingState,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableSorting: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]

const modifiers: { value: MultiSortModifier; label: string }[] = [
  { value: "either", label: "Shift or Ctrl/Cmd" },
  { value: "shift", label: "Shift" },
  { value: "ctrl", label: "Ctrl/Cmd" },
  { value: "none", label: "None (single column)" },
]

const headers = new Map<string, string>(
  sampleFields.map((field) => [field.key, field.header])
)

export function SortingExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [sorting, setSorting] = useState<SortingState>([
    { id: "status", desc: false },
  ])
  const [multiSortModifier, setMultiSortModifier] =
    useState<MultiSortModifier>("either")
  const [maxSortColumns, setMaxSortColumns] = useState(0)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">Sorted by:</span>
        <output aria-live="polite" className="font-medium">
          {sorting.length
            ? sorting
                .map(
                  (sort) =>
                    `${headers.get(sort.id) ?? sort.id} ${sort.desc ? "descending" : "ascending"}`
                )
                .join(", then ")
            : "nothing"}
        </output>
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted disabled:opacity-50"
          disabled={!sorting.length}
          onClick={() => setSorting([])}
        >
          Clear sort
        </button>
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">Add to sort with</span>
          <select
            className="rounded-md border border-border bg-background px-2 py-1"
            value={multiSortModifier}
            onChange={(event) =>
              setMultiSortModifier(event.target.value as MultiSortModifier)
            }
          >
            {modifiers.map((modifier) => (
              <option key={modifier.value} value={modifier.value}>
                {modifier.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">Most sort columns</span>
          <select
            className="rounded-md border border-border bg-background px-2 py-1"
            value={maxSortColumns}
            onChange={(event) => setMaxSortColumns(Number(event.target.value))}
          >
            <option value={0}>No limit</option>
            {[2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        multiSortModifier={multiSortModifier}
        maxMultiSortColCount={maxSortColumns || undefined}
        state={{ sorting }}
        onSortingChange={(updater) =>
          setSorting((old) => functionalUpdate(updater, old))
        }
        className="min-h-80 flex-1"
      />
      <p className="text-sm text-muted-foreground">
        Click a header to sort. Shift-click or Ctrl-click (Cmd-click on macOS)
        adds a column, and on a focused header Enter sorts while Shift+Enter or
        Ctrl/Cmd+Enter adds. The Order column cannot be sorted.
      </p>
    </div>
  )
}
