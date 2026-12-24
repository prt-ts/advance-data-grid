"use client"

import {
  functionalUpdate,
  type DataGridColumnDef,
  type MultiSortModifier,
  type SortingState,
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
  DataGrid,
  InlineField,
  Muted,
  Note,
  Page,
  Select,
  Strong,
} from "@/examples/ui"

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
    <Page>
      <Controls>
        <Muted>Sorted by:</Muted>
        <Strong aria-live="polite">
          {sorting.length
            ? sorting
                .map(
                  (sort) =>
                    `${headers.get(sort.id) ?? sort.id} ${sort.desc ? "descending" : "ascending"}`
                )
                .join(", then ")
            : "nothing"}
        </Strong>
        <Button disabled={!sorting.length} onClick={() => setSorting([])}>
          Clear sort
        </Button>
        <InlineField>
          <Muted>Add to sort with</Muted>
          <Select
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
          </Select>
        </InlineField>
        <InlineField>
          <Muted>Most sort columns</Muted>
          <Select
            value={maxSortColumns}
            onChange={(event) => setMaxSortColumns(Number(event.target.value))}
          >
            <option value={0}>No limit</option>
            {[2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </Select>
        </InlineField>
      </Controls>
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
      />
      <Note>
        Click a header to sort. Shift-click or Ctrl-click (Cmd-click on macOS)
        adds a column, and on a focused header Enter sorts while Shift+Enter or
        Ctrl/Cmd+Enter adds. The Order column cannot be sorted.
      </Note>
    </Page>
  )
}
