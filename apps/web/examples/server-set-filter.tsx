"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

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
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <label className="flex flex-col gap-1">
            Values response time
            <select
              className="rounded-md border border-border bg-background px-2 py-1"
              value={delay}
              onChange={(event) => setDelay(Number(event.target.value))}
            >
              <option value={0}>Instant</option>
              <option value={600}>600 ms</option>
              <option value={2000}>2 s</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={failValues}
              onChange={(event) => setFailValues(event.target.checked)}
            />
            Fail values requests
          </label>
        </div>
        <DataGrid
          aria-label="Orders from the server"
          className="min-h-80 flex-1"
          columns={columns}
          dataSource={dataSource}
          getRowId={(row) => row.id}
          quickSearch
        />
      </div>
      <section
        aria-label="Set Filter value requests"
        className="flex w-full flex-col gap-2 text-sm lg:w-72"
      >
        <h2 className="font-medium">Set Filter value requests</h2>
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
