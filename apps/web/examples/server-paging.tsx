"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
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
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <label className="flex flex-col gap-1">
            Response time
            <select
              className="rounded-md border border-border bg-background px-2 py-1"
              value={delay}
              onChange={(event) => setDelay(Number(event.target.value))}
            >
              <option value={0}>Instant</option>
              <option value={400}>400 ms</option>
              <option value={1500}>1.5 s</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={reportRowCount}
              onChange={(event) => setReportRowCount(event.target.checked)}
            />
            Server reports the row count
          </label>
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              const page = Number(pageInput)
              if (Number.isInteger(page) && page > 0) {
                setPagination((old) => ({ ...old, pageIndex: page - 1 }))
              }
            }}
          >
            <label className="flex flex-col gap-1">
              Go to page
              <input
                type="number"
                min={1}
                className="w-24 rounded-md border border-border bg-background px-2 py-1"
                value={pageInput}
                onChange={(event) => setPageInput(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className="rounded-md border border-border px-3 py-1"
            >
              Go
            </button>
          </form>
          <output className="font-mono text-xs text-muted-foreground">
            pagination: {JSON.stringify(pagination)}
          </output>
        </div>
        <DataGrid
          aria-label="Orders from the server"
          className="min-h-80 flex-1"
          columns={columns}
          dataSource={dataSource}
          serverPaging
          state={{ pagination }}
          onPaginationChange={setPagination}
          pageSizeOptions={[25, 50, 100, 250]}
          getRowId={(row) => row.id}
          quickSearch
        />
      </div>
      <section
        aria-label="Data Source requests"
        className="flex w-full flex-col gap-2 text-sm lg:w-72"
      >
        <h2 className="font-medium">Data Source requests</h2>
        <ol className="flex flex-col gap-1">
          {log.map((entry) => (
            <li
              key={entry.id}
              className="rounded-md border border-border px-2 py-1 font-mono text-xs"
            >
              {entry.text}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
