"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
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
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "product", header: "Product", size: 180, filter: "set" },
  { accessorKey: "status", header: "Status", dataType: "select", size: 140 },
  {
    accessorKey: "inStock",
    header: "In stock",
    dataType: "boolean",
    filter: "set",
    size: 120,
  },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
]

interface LoggedRequest {
  id: number
  text: string
  outcome: "pending" | "loaded" | "failed" | "cancelled"
}

const rows = makeSampleRows(200_000)

export function ServerSetFilterExample() {
  const [delay, setDelay] = useState(600)
  const [failValues, setFailValues] = useState(false)
  const [log, setLog] = useState<LoggedRequest[]>([])

  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const server = createInMemoryDataSource(rows, { delay: 300 })
    let next = 0
    const sleep = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms))
    return {
      getRows: server.getRows,
      getSetFilterValues: async (request) => {
        const id = ++next
        const update = (outcome: LoggedRequest["outcome"]) =>
          setLog((old) =>
            old.map((entry) =>
              entry.id === id ? { ...entry, outcome } : entry
            )
          )
        const others = request.columnFilters.map((filter) => filter.id)
        const text = `values of ${request.columnId}${
          others.length ? `, filtered by ${others.join(", ")}` : ""
        }${request.quickSearch ? `, search “${request.quickSearch}”` : ""}`
        setLog((old) =>
          [{ id, text, outcome: "pending" as const }, ...old].slice(0, 12)
        )
        try {
          await sleep(delay)
          if (failValues) throw new Error("Server error")
          const values = await server.getSetFilterValues!(request)
          update(request.signal.aborted ? "cancelled" : "loaded")
          return values
        } catch (error) {
          update(request.signal.aborted ? "cancelled" : "failed")
          throw error
        }
      },
    }
  }, [delay, failValues])

  return (
    <SplitPage>
      <Page>
        <Controls>
          <Field>
            Values response time
            <Select
              value={delay}
              onChange={(event) => setDelay(Number(event.target.value))}
            >
              <option value={0}>Instant</option>
              <option value={600}>600 ms</option>
              <option value={2000}>2 s</option>
            </Select>
          </Field>
          <InlineField>
            <Checkbox
              checked={failValues}
              onChange={(event) => setFailValues(event.target.checked)}
            />
            Fail values requests
          </InlineField>
        </Controls>
        <DataGrid
          aria-label="Orders from the server"
          columns={columns}
          dataSource={dataSource}
          getRowId={(row) => row.id}
          quickSearch
        />
      </Page>
      <SidePane aria-label="Set Filter value requests">
        <Heading>Set Filter value requests</Heading>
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
