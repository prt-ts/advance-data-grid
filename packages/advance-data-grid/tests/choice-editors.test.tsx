import {
  applyEditTransactionToRows,
  createAsyncPickerCellEditor,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Issue {
  id: string
  status: string
  labels: string[]
  owner: string | null
  tags: string[]
}

const issues: Issue[] = [
  { id: "i1", status: "open", labels: ["bug"], owner: "Ada", tags: ["ui"] },
  { id: "i2", status: "done", labels: [], owner: null, tags: [] },
]

const people = ["Ada", "Alan", "Grace", "Linus", "Margaret"]

type Load = (query: string, signal: AbortSignal) => Promise<string[]>

function columns(load: Load): DataGridColumnDef<Issue>[] {
  return [
    {
      accessorKey: "status",
      header: "Status",
      dataType: "select",
      editable: true,
      editorOptions: [
        { value: "open", label: "Open" },
        { value: "doing", label: "In progress" },
        { value: "done", label: "Done" },
      ],
      size: 90,
    },
    {
      accessorKey: "labels",
      header: "Labels",
      editable: true,
      cellEditor: "multiSelect",
      editorOptions: ["bug", "feature", "docs"],
      cell: ({ getValue }) => (getValue() as string[]).join(", "),
      size: 90,
    },
    {
      accessorKey: "owner",
      header: "Owner",
      editable: true,
      cellEditor: createAsyncPickerCellEditor<Issue>({
        delay: 0,
        loadOptions: (query, { signal }) => load(query, signal),
      }),
      size: 90,
    },
    {
      accessorKey: "tags",
      header: "Tags",
      editable: true,
      cellEditor: "tags",
      cell: ({ getValue }) => (getValue() as string[]).join(", "),
      size: 90,
    },
  ]
}

const instantLoad: Load = async (query) =>
  people.filter((name) => name.toLowerCase().startsWith(query.toLowerCase()))

function Issues({
  transactions,
  load,
}: {
  transactions: EditTransaction[]
  load: Load
}) {
  const [data, setData] = useState(issues)
  const [cols] = useState(() => columns(load))
  return (
    <>
      <DataGrid
        aria-label="Issues"
        data={data}
        columns={cols}
        getRowId={(issue) => issue.id}
        onEditTransaction={(transaction) => {
          transactions.push(transaction)
          setData((rows) =>
            applyEditTransactionToRows(rows, transaction, (row) => row.id)
          )
        }}
        style={{ height: 240, width: 420 }}
      />
      <button type="button">After</button>
    </>
  )
}

async function renderIssues(load: Load = instantLoad) {
  const transactions: EditTransaction[] = []
  await render(<Issues transactions={transactions} load={load} />)
  return transactions
}

const grid = () => page.getByRole("grid", { name: "Issues" })
const cell = (row: number, column: number) =>
  grid().getByRole("row").nth(row).getByRole("gridcell").nth(column)
const focusCell = async (row: number, column: number) => {
  await cell(row, column).click()
  await expect.element(cell(row, column)).toHaveFocus()
}
const popup = () => page.getByRole("dialog")
const changes = (transactions: EditTransaction[]) =>
  transactions.flatMap((t) => t.changes.map((c) => c.newValue))

test("the select Cell Editor offers the column's options and saves the chosen one from the keyboard", async () => {
  const transactions = await renderIssues()
  await focusCell(1, 0)

  await userEvent.keyboard("{Enter}")
  const list = popup().getByRole("listbox", { name: "Options" })
  await expect.element(list).toHaveFocus()
  await expect
    .element(list.getByRole("option", { selected: true }))
    .toHaveTextContent("Open")
  await expect.element(list.getByRole("option")).toHaveLength(3)

  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(list.getByRole("option", { selected: true }))
    .toHaveTextContent("In progress")
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(2, 0)).toHaveFocus()

  // typing starts the edit and jumps to the matching label
  await focusCell(2, 0)
  await userEvent.keyboard("o")
  await expect
    .element(
      popup().getByRole("listbox").getByRole("option", { selected: true })
    )
    .toHaveTextContent("Open")
  await userEvent.keyboard("{Escape}")
  await expect.element(popup()).not.toBeInTheDocument()

  // a click saves at once
  await focusCell(2, 0)
  await userEvent.keyboard("{F2}")
  await popup().getByRole("option", { name: "Open" }).click()
  await expect.element(popup()).not.toBeInTheDocument()

  expect(changes(transactions)).toEqual(["doing", "open"])
  await expect.element(cell(2, 0)).toHaveTextContent("open")
})

test("the multi-select Cell Editor ticks options with Space and saves them as an array", async () => {
  const transactions = await renderIssues()
  await focusCell(1, 1)

  await userEvent.keyboard("{Enter}")
  const list = popup().getByRole("listbox", { name: "Options" })
  await expect.element(list).toHaveFocus()
  await expect.element(list).toHaveAttribute("aria-multiselectable", "true")
  await expect
    .element(list.getByRole("option", { name: "bug" }))
    .toHaveAttribute("aria-selected", "true")

  await userEvent.keyboard("{End} {Home} ")
  await expect
    .element(list.getByRole("option", { name: "bug" }))
    .toHaveAttribute("aria-selected", "false")
  await expect
    .element(list.getByRole("option", { name: "docs" }))
    .toHaveAttribute("aria-selected", "true")
  await list.getByRole("option", { name: "feature" }).click()
  await expect.element(popup()).toBeInTheDocument()

  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 1)).toHaveTextContent("feature, docs")

  // nothing changed: no Edit Transaction
  await focusCell(2, 1)
  await userEvent.keyboard("{Enter}{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()

  expect(changes(transactions)).toEqual([["feature", "docs"]])
})

test("the async picker loads options as the user types, ignores earlier responses and shows loading and empty states", async () => {
  const pending: {
    query: string
    resolve: (names: string[]) => void
    signal: AbortSignal
  }[] = []
  const load: Load = (query, signal) =>
    new Promise((resolve) => pending.push({ query, resolve, signal }))
  const transactions = await renderIssues(load)
  await focusCell(1, 2)

  await userEvent.keyboard("{Enter}")
  const input = popup().getByRole("combobox", { name: "Edit Owner" })
  await expect.element(input).toHaveFocus()
  await expect.element(popup().getByText("Loading…")).toBeInTheDocument()
  await expect.poll(() => pending.map((p) => p.query)).toEqual([""])

  await userEvent.keyboard("a")
  await expect.poll(() => pending.map((p) => p.query)).toEqual(["", "a"])
  expect(pending[0]!.signal.aborted).toBe(true)
  await userEvent.keyboard("l")
  await expect.poll(() => pending.map((p) => p.query)).toEqual(["", "a", "al"])

  // the "al" response comes first, then the stale "a" one
  pending[2]!.resolve(["Alan"])
  await expect.element(popup().getByRole("option")).toHaveLength(1)
  pending[1]!.resolve(["Ada", "Alan"])
  pending[0]!.resolve(people)
  await new Promise((resolve) => setTimeout(resolve, 50))
  await expect.element(popup().getByRole("option")).toHaveLength(1)
  await expect
    .element(popup().getByRole("option", { name: "Alan" }))
    .toBeInTheDocument()
  await expect.element(popup().getByText("Loading…")).not.toBeInTheDocument()

  await userEvent.keyboard("z")
  pending[3]!.resolve([])
  await expect.element(popup().getByText("No matches")).toBeInTheDocument()
  await userEvent.keyboard("{Backspace}")
  pending[4]!.resolve(["Alan", "Alonzo"])
  await expect.element(popup().getByRole("option")).toHaveLength(2)

  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(input)
    .toHaveAttribute(
      "aria-activedescendant",
      popup().getByRole("option", { name: "Alonzo" }).element().id
    )
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(2, 2)).toHaveFocus()
  expect(changes(transactions)).toEqual(["Alonzo"])
})

test("the async picker can be picked with a click", async () => {
  const transactions = await renderIssues()
  await focusCell(2, 2)
  await userEvent.keyboard("g")
  await popup().getByRole("option", { name: "Grace" }).click()
  await expect.element(popup()).not.toBeInTheDocument()
  expect(changes(transactions)).toEqual(["Grace"])
})

test("the tags Cell Editor adds and removes free-text values from the keyboard", async () => {
  const transactions = await renderIssues()
  await focusCell(1, 3)

  await userEvent.keyboard("{Enter}")
  const input = popup().getByRole("textbox", { name: "Edit Tags" })
  await expect.element(input).toHaveFocus()
  await expect
    .element(popup().getByRole("button", { name: "Remove ui" }))
    .toBeInTheDocument()

  await userEvent.keyboard("api{Enter}docs,urgent{Enter}")
  await expect.element(input).toHaveValue("")
  await expect.element(input).toHaveFocus()
  await expect
    .element(popup().getByRole("button", { name: /^Remove/ }))
    .toHaveLength(4)

  // Backspace on an empty input removes the last tag
  await userEvent.keyboard("{Backspace}")
  await expect
    .element(popup().getByRole("button", { name: "Remove urgent" }))
    .not.toBeInTheDocument()

  // ArrowLeft walks into the tags; Delete removes the focused one
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
  await expect
    .element(popup().getByRole("button", { name: "Remove api" }))
    .toHaveFocus()
  await userEvent.keyboard("{Delete}")
  await expect
    .element(popup().getByRole("button", { name: "Remove docs" }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(input).toHaveFocus()

  // Enter on an empty input saves; typed text not yet added is kept on Tab
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 3)).toHaveTextContent("ui, docs")

  await focusCell(2, 3)
  await userEvent.keyboard("new{Tab}")
  await expect.element(popup()).not.toBeInTheDocument()

  expect(changes(transactions)).toEqual([["ui", "docs"], ["new"]])
})
