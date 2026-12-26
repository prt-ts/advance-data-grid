"use client"

import {
  applyEditTransactionToRows,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"

import {
  Block,
  DataGrid,
  Heading,
  InlineField,
  Page,
  PlainList,
  Select,
} from "@/examples/ui"

interface Task {
  id: string
  title: string
  notes: string
  due: Date | null
  reminder: Date | null
  start: string | null
}

const titles = [
  "Plan release",
  "Review designs",
  "Write docs",
  "Fix login bug",
  "Call supplier",
  "Update roadmap",
]

const tasks: Task[] = Array.from({ length: 200 }, (_, index) => ({
  id: `T-${1001 + index}`,
  title: titles[index % titles.length]!,
  notes:
    index % 3 === 0 ? "Check with the team first.\nThen share the notes." : "",
  due: index % 5 === 4 ? null : new Date(2027, 0, 4 + (index % 40)),
  reminder:
    index % 4 === 0
      ? null
      : new Date(2027, 0, 3 + (index % 40), 9 + (index % 8), (index % 2) * 30),
  start:
    index % 6 === 5
      ? null
      : `${String(8 + (index % 10)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
}))

const columns: DataGridColumnDef<Task>[] = [
  { accessorKey: "id", header: "Task", size: 90 },
  { accessorKey: "title", header: "Title", size: 160, editable: true },
  {
    accessorKey: "notes",
    header: "Notes",
    size: 220,
    editable: true,
    cellEditor: "longText",
    editorPlaceholder: "What should others know?",
  },
  {
    accessorKey: "due",
    header: "Due",
    dataType: "date",
    size: 130,
    editable: true,
  },
  {
    accessorKey: "reminder",
    header: "Reminder",
    dataType: "datetime",
    size: 190,
    editable: true,
  },
  {
    accessorKey: "start",
    header: "Starts at",
    dataType: "time",
    size: 110,
    editable: true,
  },
]

const locales = [
  { value: "", label: "Your locale" },
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "de-DE", label: "Deutsch" },
  { value: "ja-JP", label: "日本語" },
]

const show = (value: unknown) =>
  value instanceof Date ? value.toISOString() : JSON.stringify(value)

export function PopupEditorsExample() {
  const [rows, setRows] = useState(tasks)
  const [locale, setLocale] = useState("")
  const [log, setLog] = useState<EditTransaction[]>([])

  return (
    <Page>
      <InlineField>
        Locale
        <Select
          value={locale}
          onChange={(event) => setLocale(event.target.value)}
        >
          {locales.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </InlineField>
      <DataGrid
        aria-label="Tasks"
        locale={locale || undefined}
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        onEditTransaction={(transaction) => {
          setLog((old) => [transaction, ...old].slice(0, 5))
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }}
      />
      <Block>
        <Heading>Edit Transactions received</Heading>
        <PlainList aria-live="polite">
          {log.length === 0 ? (
            <li>none yet</li>
          ) : (
            log.map((transaction, index) => (
              <li key={log.length - index}>
                {transaction.changes
                  .map(
                    (change) =>
                      `${change.rowId} ${change.columnId}: ${show(change.oldValue)} → ${show(change.newValue)}`
                  )
                  .join(", ")}
              </li>
            ))
          )}
        </PlainList>
      </Block>
    </Page>
  )
}
