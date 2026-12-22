"use client"

import { dataGridFeatures } from "@prt-ts/advance-data-grid/headless"
import {
  columnGroupingFeature,
  createGroupedRowModel,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import {
  createTableWorker,
  createWorkerRowModel,
  workerRowModelsFeature,
} from "@tanstack/react-table/experimental-worker-plugin"
import { useEffect, useState } from "react"

import {
  benchmarkOperations,
  benchmarkColumns,
  createBenchmarkRows,
  processingFeatures,
  rowCount,
  type BenchmarkOperation,
  type BenchmarkRow,
} from "@/components/benchmark/benchmark-table"

interface Measurement {
  rows: number
  ms: number
  blockedMs: number
}

interface ProcessingTable {
  setSorting: (sorting: { id: string; desc: boolean }[]) => void
  setColumnFilters: (filters: { id: string; value: unknown }[]) => void
  setGrouping: (grouping: string[]) => void
  getRowModel: () => { rows: unknown[] }
}

type Measure = (apply: () => void) => Promise<Measurement>

// The Grid's own features, plus stock grouping until the Grid has it.
const mainThreadFeatures = tableFeatures({
  ...dataGridFeatures,
  columnGroupingFeature,
  groupedRowModel: createGroupedRowModel(),
  filterFns: processingFeatures.filterFns,
})

const tableWorker = createTableWorker({
  createWorker: () =>
    new Worker(new URL("./row-models.worker.ts", import.meta.url), {
      type: "module",
    }),
})
const workerFeatures = tableFeatures({
  ...processingFeatures,
  workerRowModelsFeature,
  filteredRowModel: createWorkerRowModel(tableWorker, "filtered"),
  groupedRowModel: createWorkerRowModel(tableWorker, "grouped"),
  sortedRowModel: createWorkerRowModel(tableWorker, "sorted"),
})

export function MainThreadRowModelBenchmark() {
  const [data, setData] = useState<BenchmarkRow[]>([])
  const table = useTable({
    features: mainThreadFeatures,
    columns: benchmarkColumns,
    data,
  })
  const measure: Measure = async (apply) => {
    const start = performance.now()
    apply()
    const rows = table.getRowModel().rows.length
    const ms = performance.now() - start
    return { rows, ms, blockedMs: ms }
  }
  return (
    <BenchmarkPanel
      table={table}
      measure={measure}
      hasData={data.length > 0}
      onLoad={setData}
    />
  )
}

export function WorkerRowModelBenchmark() {
  const [data, setData] = useState<BenchmarkRow[]>([])
  const table = useTable({
    features: workerFeatures,
    columns: benchmarkColumns,
    data,
  })
  useEffect(() => () => tableWorker.terminate(), [])
  const measure: Measure = (apply) =>
    new Promise((resolve) => {
      const start = performance.now()
      const startVersion = table.atoms.workerRowModels.get().version
      let syncMs = 0
      const subscription = table.atoms.workerRowModels.subscribe((state) => {
        if (state.isPending || state.version === startVersion) return
        subscription.unsubscribe()
        const rebuildStart = performance.now()
        const rows = table.getRowModel().rows.length
        const end = performance.now()
        resolve({
          rows,
          ms: end - start,
          blockedMs: syncMs + end - rebuildStart,
        })
      })
      apply()
      table.getRowModel()
      syncMs = performance.now() - start
    })
  return (
    <BenchmarkPanel
      table={table}
      measure={measure}
      hasData={data.length > 0}
      onLoad={setData}
    />
  )
}

function BenchmarkPanel({
  table,
  measure,
  hasData,
  onLoad,
}: {
  table: ProcessingTable
  measure: Measure
  hasData: boolean
  onLoad: (data: BenchmarkRow[]) => void
}) {
  const [results, setResults] = useState<Record<string, Measurement>>({})
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    const frame = requestAnimationFrame(() => onLoad(createBenchmarkRows()))
    return () => cancelAnimationFrame(frame)
  }, [onLoad])

  const record = (name: string, apply: () => void) =>
    measure(apply).then((measurement) => {
      setResults((previous) => ({ ...previous, [name]: measurement }))
      setBusy(false)
    })
  const run = (name: string, apply: () => void) => {
    setBusy(true)
    void record(name, apply)
  }

  useEffect(() => {
    if (hasData) void record("Load", () => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the rows arrive
  }, [hasData])

  const reset = () => {
    table.setSorting([])
    table.setColumnFilters([])
    table.setGrouping([])
  }

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm text-muted-foreground">
        {results.Load
          ? `${rowCount.toLocaleString("en-US")} rows ready`
          : `Loading ${rowCount.toLocaleString("en-US")} rows…`}
      </p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(benchmarkOperations) as BenchmarkOperation[]).map(
          (name) => (
            <button
              key={name}
              type="button"
              disabled={busy}
              onClick={() => {
                const state = benchmarkOperations[name]
                run(name, () => {
                  if ("sorting" in state) table.setSorting([...state.sorting])
                  if ("columnFilters" in state)
                    table.setColumnFilters([...state.columnFilters])
                  if ("grouping" in state)
                    table.setGrouping([...state.grouping])
                })
              }}
              className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50"
            >
              {name}
            </button>
          )
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => run("Reset", reset)}
          className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50"
        >
          Reset
        </button>
      </div>
      <table className="w-full max-w-2xl text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="py-2 font-medium">Operation</th>
            <th className="py-2 font-medium">Rows</th>
            <th className="py-2 font-medium">Time (ms)</th>
            <th className="py-2 font-medium">Main thread blocked (ms)</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(results).map(([name, { rows, ms, blockedMs }]) => (
            <tr key={name} className="border-b border-border">
              <td className="py-2">{name}</td>
              <td className="py-2">{rows.toLocaleString("en-US")}</td>
              <td className="py-2 tabular-nums">{ms.toFixed(1)}</td>
              <td className="py-2 tabular-nums">{blockedMs.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
