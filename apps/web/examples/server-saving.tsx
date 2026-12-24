"use client"

import {
  type CommitMode,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/headless"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
} from "@prt-ts/advance-data-grid/headless"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Block,
  Controls,
  DataGrid,
  Field,
  Heading,
  Note,
  Page,
  PlainList,
  Select,
} from "@/examples/ui"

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
    <Page>
      <Controls>
        <Field>
          Commit Mode
          <Select
            value={commitMode}
            onChange={(event) =>
              setCommitMode(event.target.value as CommitMode)
            }
          >
            <option value="immediate">Immediate (after each edit)</option>
            <option value="batch">Batch (Save and Discard)</option>
          </Select>
        </Field>
      </Controls>
      <DataGrid
        key={commitMode}
        aria-label="Server orders"
        columns={columns}
        dataSource={dataSource}
        getRowId={(row) => row.id}
        commitMode={commitMode}
      />
      <Block>
        <Heading>Data Source requests</Heading>
        <PlainList aria-live="polite">
          {log.length === 0 ? (
            <li>nothing saved yet</li>
          ) : (
            log.map((entry, index) => <li key={log.length - index}>{entry}</li>)
          )}
        </PlainList>
      </Block>
      <Note>
        Edit Product, Quantity or Price. Saves go to the Data Source; a Quantity
        over 500 is refused, so that cell stays marked with the error and keeps
        your value in the Draft.
      </Note>
    </Page>
  )
}
