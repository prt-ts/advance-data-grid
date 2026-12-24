"use client"

import {
  type DataGridColumnDef,
  type DataGridDensity,
  type DataGridState,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Button,
  Capitalized,
  CodeLine,
  Controls,
  DataGrid,
  FieldGroup,
  HiddenLegend,
  InlineField,
  Note,
  Page,
  Radio,
  Strong,
} from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableResizing: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: 150,
    minSize: 80,
    maxSize: 400,
  })),
]

const densities: DataGridDensity[] = ["compact", "normal", "comfortable"]

export function ColumnSizingExample() {
  const rows = useMemo(() => makeSampleRows(10_000), [])
  const [density, setDensity] = useState<DataGridDensity>("normal")
  const [columnSizing, setColumnSizing] = useState<
    DataGridState["columnSizing"]
  >({})

  return (
    <Page>
      <Controls>
        <FieldGroup>
          <HiddenLegend>Density</HiddenLegend>
          <Strong>Density</Strong>
          {densities.map((option) => (
            <InlineField key={option}>
              <Radio
                name="density"
                value={option}
                checked={density === option}
                onChange={() => setDensity(option)}
              />
              <Capitalized>{option}</Capitalized>
            </InlineField>
          ))}
        </FieldGroup>
        <Button onClick={() => setColumnSizing({})}>Reset widths</Button>
      </Controls>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        density={density}
        state={{ columnSizing }}
        onColumnSizingChange={setColumnSizing}
      />
      <Note>
        Drag a header edge to resize (Order is fixed), double-click it to fit
        the column to what is on screen.
      </Note>
      <CodeLine aria-label="Column widths">
        {JSON.stringify(columnSizing)}
      </CodeLine>
    </Page>
  )
}
