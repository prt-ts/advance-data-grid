"use client"

import {
  applyEditTransactionToRows,
  createAsyncPickerCellEditor,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"

interface Ticket {
  id: string
  title: string
  status: string
  labels: string[]
  assignee: string | null
  tags: string[]
}

const people = [
  "Ada Lovelace",
  "Alan Turing",
  "Barbara Liskov",
  "Donald Knuth",
  "Edsger Dijkstra",
  "Frances Allen",
  "Grace Hopper",
  "Katherine Johnson",
  "Ken Thompson",
  "Linus Torvalds",
  "Margaret Hamilton",
  "Radia Perlman",
]

const statuses = [
  { value: "todo", label: "To do" },
  { value: "doing", label: "In progress" },
  { value: "review", label: "In review" },
  { value: "done", label: "Done" },
]

const labelOptions = ["bug", "feature", "docs", "performance", "security"]

const titles = [
  "Login fails on Safari",
  "Add CSV import",
  "Document the API",
  "Speed up search",
  "Rotate secrets",
]

const tickets: Ticket[] = Array.from({ length: 200 }, (_, index) => ({
  id: `TK-${101 + index}`,
  title: titles[index % titles.length]!,
  status: statuses[index % statuses.length]!.value,
  labels: [labelOptions[index % labelOptions.length]!],
  assignee: index % 3 === 2 ? null : people[index % people.length]!,
  tags: index % 2 ? ["q1"] : [],
}))

// A fake server: slower for short queries, so stale responses arrive late.
function searchPeople(query: string, signal: AbortSignal) {
  return new Promise<string[]>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        resolve(
          people.filter((name) =>
            name.toLowerCase().includes(query.toLowerCase())
          )
        ),
      300 + Math.max(0, 4 - query.length) * 200
    )
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

const statusLabel = (value: string) =>
  statuses.find((status) => status.value === value)?.label ?? value

const Badges = ({ values }: { values: string[] }) => (
  <span className="flex gap-1 overflow-hidden">
    {values.map((value) => (
      <span key={value} className="rounded-sm bg-muted px-1.5 text-xs">
        {value}
      </span>
    ))}
  </span>
)

const columns: DataGridColumnDef<Ticket>[] = [
  { accessorKey: "id", header: "Ticket", size: 90 },
  { accessorKey: "title", header: "Title", size: 200, editable: true },
  {
    accessorKey: "status",
    header: "Status",
    dataType: "select",
    editable: true,
    editorOptions: statuses,
    cell: ({ getValue }) => statusLabel(getValue() as string),
    size: 120,
  },
  {
    accessorKey: "labels",
    header: "Labels",
    editable: true,
    cellEditor: "multiSelect",
    editorOptions: labelOptions,
    cell: ({ getValue }) => <Badges values={getValue() as string[]} />,
    size: 180,
  },
  {
    accessorKey: "assignee",
    header: "Assignee",
    editable: true,
    cellEditor: createAsyncPickerCellEditor<Ticket>({
      loadOptions: (query, { signal }) => searchPeople(query, signal),
    }),
    size: 170,
  },
  {
    accessorKey: "tags",
    header: "Tags",
    editable: true,
    cellEditor: "tags",
    cell: ({ getValue }) => <Badges values={getValue() as string[]} />,
    size: 180,
  },
]

export function ChoiceEditorsExample() {
  const [rows, setRows] = useState(tickets)
  const [log, setLog] = useState<EditTransaction[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DataGrid
        aria-label="Tickets"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        onEditTransaction={(transaction) => {
          setLog((old) => [transaction, ...old].slice(0, 5))
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }}
        className="min-h-80 flex-1"
      />
      <div className="text-sm">
        <h2 className="font-medium">Edit Transactions received</h2>
        <ol aria-live="polite" className="text-muted-foreground">
          {log.length === 0 ? (
            <li>none yet</li>
          ) : (
            log.map((transaction, index) => (
              <li key={log.length - index}>
                {transaction.changes
                  .map(
                    (change) =>
                      `${change.rowId} ${change.columnId}: ${JSON.stringify(change.oldValue)} → ${JSON.stringify(change.newValue)}`
                  )
                  .join(", ")}
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  )
}
