"use client"

import {
  createInMemoryDataSource,
  type DataGridColumnDef,
  type DataGridDataSource,
  type DataGridViews,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useCallback, useMemo, useRef, useState } from "react"

import {
  Button,
  Code,
  Controls,
  DataGrid,
  Heading,
  InlineField,
  Log,
  LogEntry,
  Page,
  Select,
  SidePane,
  SplitPage,
} from "@/examples/ui"
import { viewsStore } from "@/examples/views-store"

type Loading = "fast" | "slow" | "hang" | "fail"

const delays = { fast: 300, slow: 3000, fail: 300 }

const { read: readViews, write: writeViews } = viewsStore("orders")

const starterViews: DataGridViews = {
  defaultViewId: "to-ship",
  views: [
    {
      id: "to-ship",
      name: "To ship",
      layout: {
        columnFilters: [
          { id: "status", value: { kind: "set", values: ["Pending"] } },
        ],
        sorting: [{ id: "orderedOn", desc: false }],
        columnVisibility: { discount: false, updatedAt: false },
        columnPinning: { start: ["status"], end: [] },
      },
    },
    {
      id: "by-status",
      name: "Grouped by status",
      layout: { grouping: ["status"] },
    },
  ],
}

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableGrouping: false },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 140,
  })),
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function SavedViewsExample() {
  const [loading, setLoading] = useState<Loading>("fast")
  const [run, setRun] = useState(0)
  const [saved, setSaved] = useState<DataGridViews | null>(null)
  const [log, setLog] = useState<string[]>([])
  const started = useRef(0)
  const currentRun = useRef(0)

  const report = useCallback((text: string) => {
    if (!started.current) started.current = performance.now()
    const seconds = ((performance.now() - started.current) / 1000).toFixed(1)
    setLog((old) => [...old, `${seconds} s: ${text}`].slice(-12))
  }, [])
  const reopen = () => {
    started.current = 0
    currentRun.current++
    setLog([])
    setRun(currentRun.current)
  }

  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const server = createInMemoryDataSource(makeSampleRows(20_000), {
      delay: 900,
    })
    return {
      ...server,
      getRows: async (request) => {
        report("asked for rows")
        const result = await server.getRows(request)
        report("rows arrived")
        return result
      },
    }
  }, [report])

  const getViews = async () => {
    report("asked for views")
    if (loading === "hang") return new Promise<never>(() => {})
    await wait(delays[loading])
    if (currentRun.current !== run) return null
    if (loading === "fail") {
      report("views failed")
      throw new Error("The views service is down")
    }
    const views = (await readViews()) ?? starterViews
    report("views arrived")
    setSaved(views)
    return views
  }
  const setViews = async (views: DataGridViews) => {
    await writeViews(views)
    report("views saved")
    setSaved(views)
  }

  return (
    <SplitPage>
      <Page>
        <Controls>
          <InlineField>
            Views load
            <Select
              value={loading}
              onChange={(event) => {
                setLoading(event.target.value as Loading)
                reopen()
              }}
            >
              <option value="fast">Normally</option>
              <option value="slow">After 3 seconds</option>
              <option value="hang">Never (the Grid stops waiting)</option>
              <option value="fail">With an error</option>
            </Select>
          </InlineField>
          <Button onClick={reopen}>Reopen the Grid</Button>
          <Button
            onClick={async () => {
              await writeViews(starterViews)
              reopen()
            }}
          >
            Reset the demo
          </Button>
        </Controls>
        <DataGrid
          key={`run-${run}`}
          aria-label="Orders with saved views"
          dataSource={dataSource}
          columns={columns}
          getRowId={(row) => row.id}
          groupPanel
          getViews={getViews}
          setViews={setViews}
          sidePanel={{ defaultOpenPanel: "views" }}
        />
      </Page>
      <SidePane>
        <Heading id="views-log">What loads when</Heading>
        <Log>
          {log.map((text, index) => (
            <LogEntry key={index}>{text}</LogEntry>
          ))}
        </Log>
        <Heading id="views-config">Saved config in IndexedDB</Heading>
        <Code tabIndex={0}>
          {saved ? JSON.stringify(saved, null, 2) : "Not loaded."}
        </Code>
      </SidePane>
    </SplitPage>
  )
}
