"use client"

import {
  functionalUpdate,
  type DataGridColumnDef,
  type GroupingState,
  type PivotState,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Checkbox,
  Controls,
  DataGrid,
  FieldGroup,
  HiddenLegend,
  InlineField,
  Muted,
  Page,
} from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "status", header: "Status", dataType: "select", size: 170 },
  { accessorKey: "product", header: "Product", size: 150 },
  { accessorKey: "inStock", header: "In stock", dataType: "boolean" },
  { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
  {
    accessorKey: "discount",
    header: "Discount",
    dataType: "percent",
    aggregationFn: "mean",
  },
]

const fields = [
  { id: "status", label: "Status" },
  { id: "product", label: "Product" },
  { id: "inStock", label: "In stock" },
  { id: "orderedOn", label: "Ordered on" },
]

const valueFields = [
  { id: "quantity", label: "Quantity" },
  { id: "price", label: "Price" },
  { id: "discount", label: "Discount" },
]

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((item) => item !== id) : [...list, id]

function Choices({
  legend,
  options,
  chosen,
  onToggle,
}: {
  legend: string
  options: { id: string; label: string }[]
  chosen: string[]
  onToggle: (id: string) => void
}) {
  return (
    <FieldGroup>
      <HiddenLegend>{legend}</HiddenLegend>
      <Muted aria-hidden>{legend}</Muted>
      {options.map((option) => (
        <InlineField key={option.id}>
          <Checkbox
            checked={chosen.includes(option.id)}
            onChange={() => onToggle(option.id)}
          />
          {option.label}
        </InlineField>
      ))}
    </FieldGroup>
  )
}

export function PivotModeExample() {
  const rows = useMemo(() => makeSampleRows(50_000), [])
  const [grouping, setGrouping] = useState<GroupingState>(["product"])
  const [pivot, setPivot] = useState<PivotState>({
    enabled: true,
    columns: ["status"],
    values: ["quantity", "discount"],
  })
  return (
    <Page>
      <Controls>
        <InlineField>
          <Checkbox
            checked={pivot.enabled}
            onChange={(event) =>
              setPivot({ ...pivot, enabled: event.target.checked })
            }
          />
          Pivot Mode
        </InlineField>
        <Choices
          legend="Row groups"
          options={fields}
          chosen={grouping}
          onToggle={(id) => setGrouping(toggle(grouping, id))}
        />
        <Choices
          legend="Pivot columns"
          options={fields}
          chosen={pivot.columns}
          onToggle={(id) =>
            setPivot({ ...pivot, columns: toggle(pivot.columns, id) })
          }
        />
        <Choices
          legend="Values"
          options={valueFields}
          chosen={pivot.values}
          onToggle={(id) =>
            setPivot({ ...pivot, values: toggle(pivot.values, id) })
          }
        />
      </Controls>
      <DataGrid
        aria-label="Order pivot"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        state={{ grouping, pivot }}
        onGroupingChange={(updater) =>
          setGrouping((old) => functionalUpdate(updater, old))
        }
        onPivotChange={(updater) =>
          setPivot((old) => functionalUpdate(updater, old))
        }
      />
    </Page>
  )
}
