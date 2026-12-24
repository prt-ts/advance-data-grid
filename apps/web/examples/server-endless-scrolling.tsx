"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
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
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 220 : 160,
  })),
]

interface LoggedRequest {
  id: number
  text: string
  outcome: "pending" | "loaded" | "failed" | "cancelled"
}

const rowCountOptions = [10_000, 200_000, 1_000_000]

export function ServerEndlessScrollingExample() {
  const [rowCount, setRowCount] = useState(200_000)
  const [delay, setDelay] = useState(400)
  const [blockSize, setBlockSize] = useState(100)
  const [failSome, setFailSome] = useState(false)
  const [reportRowCount, setReportRowCount] = useState(true)
  const [log, setLog] = useState<LoggedRequest[]>([])
  const rows = useMemo(() => makeSampleRows(rowCount), [rowCount])

  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const server = createInMemoryDataSource(rows, {
      delay,
      reportRowCount,
      filterTypes: { updatedAt: "datetime" },
    })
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
        const sort = request.sorting
          .map((sort) => `${sort.id} ${sort.desc ? "desc" : "asc"}`)
          .join(", ")
        const text = `rows ${request.startRow}–${request.endRow - 1}${
          sort ? `, sort ${sort}` : ""
        }${request.columnFilters.length ? `, ${request.columnFilters.length} filter(s)` : ""}${
          request.quickSearch ? `, search “${request.quickSearch}”` : ""
        }`
        setLog((old) =>
          [{ id, text, outcome: "pending" as const }, ...old].slice(0, 12)
        )
        try {
          const result = await server.getRows(request)
          if (failSome && Math.random() < 0.3) throw new Error("Server error")
          update("loaded")
          return result
        } catch (error) {
          update(request.signal.aborted ? "cancelled" : "failed")
          throw error
        }
      },
    }
  }, [rows, delay, reportRowCount, failSome])

  return (
    <SplitPage>
      <Page>
        <Controls>
          <Field>
            Rows on the server
            <Select
              value={rowCount}
              onChange={(event) => setRowCount(Number(event.target.value))}
            >
              {rowCountOptions.map((count) => (
                <option key={count} value={count}>
                  {count.toLocaleString()}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            Response time
            <Select
              value={delay}
              onChange={(event) => setDelay(Number(event.target.value))}
            >
              <option value={0}>Instant</option>
              <option value={400}>400 ms</option>
              <option value={1500}>1.5 s</option>
            </Select>
          </Field>
          <Field>
            Block size
            <Select
              value={blockSize}
              onChange={(event) => setBlockSize(Number(event.target.value))}
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={500}>500</option>
            </Select>
          </Field>
          <InlineField>
            <Checkbox
              checked={failSome}
              onChange={(event) => setFailSome(event.target.checked)}
            />
            Fail some blocks
          </InlineField>
          <InlineField>
            <Checkbox
              checked={reportRowCount}
              onChange={(event) => setReportRowCount(event.target.checked)}
            />
            Server reports the row count
          </InlineField>
        </Controls>
        <DataGrid
          aria-label="Orders from the server"
          columns={columns}
          dataSource={dataSource}
          serverBlockSize={blockSize}
          getRowId={(row) => row.id}
          quickSearch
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
