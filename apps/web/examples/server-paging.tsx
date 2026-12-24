"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
  type PaginationState,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Button,
  Checkbox,
  Controls,
  DataGrid,
  Field,
  Heading,
  InlineField,
  InlineForm,
  Input,
  Log,
  LogEntry,
  MutedCode,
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

const rows = makeSampleRows(25_000)
let requestCount = 0

export function ServerPagingExample() {
  const [delay, setDelay] = useState(400)
  const [reportRowCount, setReportRowCount] = useState(true)
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 50,
  })
  const [pageInput, setPageInput] = useState("")
  const [log, setLog] = useState<{ id: number; text: string }[]>([])

  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const server = createInMemoryDataSource(rows, {
      delay,
      reportRowCount,
      filterTypes: { updatedAt: "datetime" },
    })
    return {
      getRows: (request) => {
        const sort = request.sorting
          .map((sort) => `${sort.id} ${sort.desc ? "desc" : "asc"}`)
          .join(", ")
        const text = `page ${(request.pageIndex ?? 0) + 1} × ${request.pageSize}${
          sort ? `, sort ${sort}` : ""
        }${request.columnFilters.length ? `, ${request.columnFilters.length} filter(s)` : ""}${
          request.quickSearch ? `, search “${request.quickSearch}”` : ""
        }`
        const id = ++requestCount
        setLog((old) => [{ id, text }, ...old].slice(0, 12))
        return server.getRows(request)
      },
    }
  }, [delay, reportRowCount])

  return (
    <SplitPage>
      <Page>
        <Controls>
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
          <InlineField>
            <Checkbox
              checked={reportRowCount}
              onChange={(event) => setReportRowCount(event.target.checked)}
            />
            Server reports the row count
          </InlineField>
          <InlineForm
            onSubmit={(event) => {
              event.preventDefault()
              const page = Number(pageInput)
              if (Number.isInteger(page) && page > 0) {
                setPagination((old) => ({ ...old, pageIndex: page - 1 }))
              }
            }}
          >
            <Field>
              Go to page
              <Input
                type="number"
                min={1}
                value={pageInput}
                onChange={(event) => setPageInput(event.target.value)}
              />
            </Field>
            <Button type="submit">Go</Button>
          </InlineForm>
          <MutedCode>pagination: {JSON.stringify(pagination)}</MutedCode>
        </Controls>
        <DataGrid
          aria-label="Orders from the server"
          columns={columns}
          dataSource={dataSource}
          serverPaging
          state={{ pagination }}
          onPaginationChange={setPagination}
          pageSizeOptions={[25, 50, 100, 250]}
          getRowId={(row) => row.id}
          quickSearch
        />
      </Page>
      <SidePane aria-label="Data Source requests">
        <Heading>Data Source requests</Heading>
        <Log>
          {log.map((entry) => (
            <LogEntry key={entry.id}>{entry.text}</LogEntry>
          ))}
        </Log>
      </SidePane>
    </SplitPage>
  )
}
