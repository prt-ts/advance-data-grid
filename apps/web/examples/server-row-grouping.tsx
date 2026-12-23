"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type GroupingState,
} from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "status", header: "Status", dataType: "select", size: 170 },
  { accessorKey: "product", header: "Product", size: 150 },
  { accessorKey: "id", header: "Order", size: 110, enableGrouping: false },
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
  { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
]

interface LoggedRequest {
  id: number
  text: string
  outcome: "pending" | "loaded" | "failed" | "cancelled"
}

export function ServerRowGroupingExample() {
  const [delay, setDelay] = useState(600)
  const [grouping, setGrouping] = useState<GroupingState>(["status"])
  const [log, setLog] = useState<LoggedRequest[]>([])
  const rows = useMemo(() => makeSampleRows(100_000), [])

  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const server = createInMemoryDataSource(rows, { delay })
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
        const level =
          request.groupKeys.length < request.grouping.length
            ? `groups by ${request.grouping[request.groupKeys.length]}`
            : "rows"
        const path = request.groupKeys.length
          ? ` in ${request.groupKeys.join(" › ")}`
          : ""
        const aggregations = Object.entries(request.aggregations)
          .map(([column, name]) => `${name}(${column})`)
          .join(", ")
        const text = `${level}${path}, ${request.startRow}–${request.endRow - 1}${
          aggregations && level !== "rows" ? `, ${aggregations}` : ""
        }`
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
  }, [rows, delay])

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
              <option value={600}>600 ms</option>
              <option value={1500}>1.5 s</option>
            </select>
          </label>
          <button
            type="button"
            className="rounded-md border border-border px-2 py-1"
            onClick={() => setGrouping(["status", "product"])}
          >
            Group by status and product
          </button>
        </div>
        <DataGrid
          aria-label="Orders grouped on the server"
          className="min-h-80 flex-1"
          columns={columns}
          dataSource={dataSource}
          getRowId={(row) => row.id}
          state={{ grouping }}
          onGroupingChange={setGrouping}
          groupPanel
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
