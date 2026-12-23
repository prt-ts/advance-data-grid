"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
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
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <label className="flex flex-col gap-1">
            Rows on the server
            <select
              className="rounded-md border border-border bg-background px-2 py-1"
              value={rowCount}
              onChange={(event) => setRowCount(Number(event.target.value))}
            >
              {rowCountOptions.map((count) => (
                <option key={count} value={count}>
                  {count.toLocaleString()}
                </option>
              ))}
            </select>
          </label>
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
          <label className="flex flex-col gap-1">
            Block size
            <select
              className="rounded-md border border-border bg-background px-2 py-1"
              value={blockSize}
              onChange={(event) => setBlockSize(Number(event.target.value))}
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={500}>500</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={failSome}
              onChange={(event) => setFailSome(event.target.checked)}
            />
            Fail some blocks
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={reportRowCount}
              onChange={(event) => setReportRowCount(event.target.checked)}
            />
            Server reports the row count
          </label>
        </div>
        <DataGrid
          aria-label="Orders from the server"
          className="min-h-80 flex-1"
          columns={columns}
          dataSource={dataSource}
          serverBlockSize={blockSize}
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
              className="rounded-md border border-border px-2 py-1"
            >
              <span className="font-mono text-xs">{entry.text}</span>
              <span className="block text-xs text-muted-foreground">
                {entry.outcome}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
