"use client"

import {
  DataGrid,
  type CommitMode,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "product", header: "Product", size: 170, editable: true },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 120,
    editable: true,
  },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 130,
    editable: true,
  },
  { accessorKey: "status", header: "Status", dataType: "select", size: 120 },
]

const sampleRows = makeSampleRows(10_000)

const controlClass =
  "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"

export function ServerSavingExample() {
  const [commitMode, setCommitMode] = useState<CommitMode>("immediate")
  const [log, setLog] = useState<string[]>([])
  const dataSource = useMemo<DataGridDataSource<SampleRow>>(() => {
    const source = createInMemoryDataSource(sampleRows, {
      delay: 300,
      saveDelay: 600,
      getRowId: (row) => row.id,
      checkSave: (change) =>
        change.columnId === "quantity" && Number(change.newValue) > 500
          ? "Quantity can't be over 500"
          : undefined,
    })
    const write = (entry: string) =>
      setLog((old) => [entry, ...old].slice(0, 6))
    return {
      getRows: source.getRows,
      save: async (request) => {
        const count = request.transactions.flatMap((t) => t.changes).length
        write(
          `save: ${request.transactions.length} transactions, ${count} cells`
        )
        const result = await source.save!(request)
        const failed = result.failures ?? []
        write(
          failed.length
            ? `failed: ${failed.map((f) => `${f.rowId} ${f.columnId}`).join(", ")}`
            : "saved"
        )
        return result
      },
    }
  }, [])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          Commit Mode
          <select
            className={controlClass}
            value={commitMode}
            onChange={(event) =>
              setCommitMode(event.target.value as CommitMode)
            }
          >
            <option value="immediate">Immediate (after each edit)</option>
            <option value="batch">Batch (Save and Discard)</option>
          </select>
        </label>
      </div>
      <DataGrid
        key={commitMode}
        aria-label="Server orders"
        columns={columns}
        dataSource={dataSource}
        getRowId={(row) => row.id}
        commitMode={commitMode}
        className="min-h-80 flex-1"
      />
      <div className="text-sm">
        <h2 className="font-medium">Data Source requests</h2>
        <ol aria-live="polite" className="text-muted-foreground">
          {log.length === 0 ? (
            <li>nothing saved yet</li>
          ) : (
            log.map((entry, index) => <li key={log.length - index}>{entry}</li>)
          )}
        </ol>
      </div>
      <p className="text-sm text-muted-foreground">
        Edit Product, Quantity or Price. Saves go to the Data Source; a Quantity
        over 500 is refused, so that cell stays marked with the error and keeps
        your value in the Draft.
      </p>
    </div>
  )
}
