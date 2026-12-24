"use client"

import {
  type DataGridColumnDef,
  type GroupingState,
} from "@prt-ts/advance-data-grid/headless"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
  type PivotState,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Checkbox,
  Controls,
  DataGrid,
  Field,
  Heading,
  InlineField,
  Log,
  LogDetail,
  LogEntry,
  Mono,
  Page,
  Select,
  SidePane,
  SplitPage,
} from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "status", header: "Status", dataType: "select", size: 170 },
  { accessorKey: "product", header: "Product", size: 150 },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    aggregationFn: "sum",
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    aggregationFn: "mean",
  },
]

const pivotChoices: { label: string; pivot: PivotState }[] = [
  {
    label: "Product × Quantity",
    pivot: { enabled: true, columns: ["product"], values: ["quantity"] },
  },
  {
    label: "Product × Quantity, Price",
    pivot: {
      enabled: true,
      columns: ["product"],
      values: ["quantity", "price"],
    },
  },
  {
    label: "Status × Quantity",
    pivot: { enabled: true, columns: ["status"], values: ["quantity"] },
  },
]

interface LoggedRequest {
  id: number
  text: string
  outcome: "pending" | "loaded" | "failed" | "cancelled"
}

export function ServerPivotExample() {
  const [choice, setChoice] = useState(0)
  const [pivot, setPivot] = useState<PivotState>(pivotChoices[0]!.pivot)
  const [grouping, setGrouping] = useState<GroupingState>(["status"])
  const [log, setLog] = useState<LoggedRequest[]>([])
  const rows = useMemo(() => makeSampleRows(100_000), [])

  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const server = createInMemoryDataSource(rows, { delay: 500 })
    let next = 0
    return {
      getRows: async (request) => {
        const id = ++next
        const update = (outcome: LoggedRequest["outcome"]) =>
          setLog((old) =>
            old.map((entry) =>
              entry.id === id ? { ...entry, outcome } : entry
            )
          )
        const values = Object.entries(request.aggregations)
          .map(([column, name]) => `${name}(${column})`)
          .join(", ")
        const text = `rows by ${request.grouping.join(" › ") || "total"}, pivot by ${
          request.pivot?.columns.join(" › ") || "nothing"
        }, ${values}`
        setLog((old) =>
          [{ id, text, outcome: "pending" as const }, ...old].slice(0, 14)
        )
        try {
          const result = await server.getRows(request)
          update("loaded")
          return result
        } catch (error) {
          update(request.signal.aborted ? "cancelled" : "failed")
          throw error
        }
      },
    }
  }, [rows])

  return (
    <SplitPage>
      <Page>
        <Controls>
          <Field>
            Pivot
            <Select
              value={choice}
              onChange={(event) => {
                const index = Number(event.target.value)
                setChoice(index)
                setPivot(pivotChoices[index]!.pivot)
                if (pivotChoices[index]!.pivot.columns.includes("status")) {
                  setGrouping(["product"])
                } else setGrouping(["status"])
              }}
            >
              {pivotChoices.map((entry, index) => (
                <option key={entry.label} value={index}>
                  {entry.label}
                </option>
              ))}
            </Select>
          </Field>
          <InlineField>
            <Checkbox
              checked={grouping.length === 0}
              onChange={(event) =>
                setGrouping(
                  event.target.checked
                    ? []
                    : pivot.columns.includes("status")
                      ? ["product"]
                      : ["status"]
                )
              }
            />
            Totals only (no row groups)
          </InlineField>
        </Controls>
        <DataGrid
          aria-label="Orders pivoted on the server"
          columns={columns}
          dataSource={dataSource}
          getRowId={(row) => row.id}
          state={{ grouping, pivot }}
          onGroupingChange={setGrouping}
          onPivotChange={setPivot}
        />
      </Page>
      <SidePane aria-label="Data Source requests">
        <Heading>Data Source requests</Heading>
        <Log>
          {log.map((entry) => (
            <LogEntry key={entry.id}>
              <Mono>{entry.text}</Mono>
              <LogDetail>{entry.outcome}</LogDetail>
            </LogEntry>
          ))}
        </Log>
      </SidePane>
    </SplitPage>
  )
}
