"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Button,
  Checkbox,
  DataGrid,
  FieldGroup,
  InlineField,
  Legend,
  Note,
  Page,
} from "@/examples/ui"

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
    <Page>
      <FieldGroup>
        <Legend>Shown columns</Legend>
        {columnLabels.map(({ id, label }) => (
          <InlineField key={id}>
            <Checkbox
              checked={columnVisibility[id] !== false}
              onChange={(event) =>
                setColumnVisibility((old) => ({
                  ...old,
                  [id]: event.target.checked,
                }))
              }
            />
            {label}
          </InlineField>
        ))}
        <Button
          onClick={() => {
            setColumnOrder([])
            setColumnVisibility({})
          }}
        >
          Reset columns
        </Button>
        <Button
          onClick={() =>
            setColumnOrder((old) => {
              const order = old.length ? old : columnLabels.map(({ id }) => id)
              // the locked Order column stays first
              return ["id", ...order.filter((id) => id !== "id").reverse()]
            })
          }
        >
          Reverse order
        </Button>
        <InlineField>
          <Checkbox
            checked={animate}
            onChange={(event) => setAnimate(event.target.checked)}
          />
          Animate
        </InlineField>
      </FieldGroup>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        animate={animate}
        state={{ columnOrder, columnVisibility }}
        onColumnOrderChange={setColumnOrder}
        onColumnVisibilityChange={setColumnVisibility}
      />
      <Note>
        Column order:{" "}
        <output>
          {columnOrder.length ? columnOrder.join(", ") : "as defined"}
        </output>
      </Note>
    </Page>
  )
}
