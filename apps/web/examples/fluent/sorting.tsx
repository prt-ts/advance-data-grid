"use client"

import {
  Button,
  Field,
  makeStyles,
  Select,
  Text,
  tokens,
} from "@fluentui/react-components"
import {
  DataGrid,
  functionalUpdate,
  type MultiSortModifier,
  type SortingState,
} from "@prt-ts/advance-data-grid/fluent"
import { makeSampleRows, sampleFields } from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { orderColumns } from "@/examples/data/orders"
import { sortModifiers } from "@/examples/data/sort-modifiers"

const headers = new Map<string, string>([
  ["id", "Order"],
  ...sampleFields.map((field) => [field.key, field.header] as const),
])

const useStyles = makeStyles({
  controls: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalS,
  },
})

export function Sorting() {
  const styles = useStyles()
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [sorting, setSorting] = useState<SortingState>([
    { id: "status", desc: false },
  ])
  const [modifier, setModifier] = useState<MultiSortModifier>("either")
  const [maxColumns, setMaxColumns] = useState(0)
  const described = sorting.map(
    ({ id, desc }) =>
      `${headers.get(id) ?? id} ${desc ? "descending" : "ascending"}`
  )
  return (
    <>
      <div className={styles.controls}>
        <Text as="span" aria-live="polite">
          Sorted by: {described.join(", then ") || "nothing"}
        </Text>
        <Button
          size="small"
          disabled={!sorting.length}
          onClick={() => setSorting([])}
        >
          Clear sort
        </Button>
        <Field label="Add to sort with" orientation="horizontal">
          <Select
            size="small"
            value={modifier}
            onChange={(_, { value }) => setModifier(value as MultiSortModifier)}
          >
            {sortModifiers.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Most sort columns" orientation="horizontal">
          <Select
            size="small"
            value={maxColumns}
            onChange={(_, { value }) => setMaxColumns(Number(value))}
          >
            <option value={0}>No limit</option>
            {[2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={orderColumns}
        getRowId={(row) => row.id}
        multiSortModifier={modifier}
        maxMultiSortColCount={maxColumns || undefined}
        state={{ sorting }}
        onSortingChange={(updater) =>
          setSorting((old) => functionalUpdate(updater, old))
        }
        style={{ flex: 1, minHeight: 320 }}
      />
    </>
  )
}
