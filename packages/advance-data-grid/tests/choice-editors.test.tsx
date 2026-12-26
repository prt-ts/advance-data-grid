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
  // the options, then Clear selection
  await expect.element(list.getByRole("option")).toHaveLength(4)

  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(list.getByRole("option", { selected: true }))
    .toHaveTextContent("In progress")
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 0)).toHaveFocus()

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

  await userEvent.keyboard("{End}{ArrowUp} {Home} ")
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

test("the arrow keys wrap around the ends of a dropdown", async () => {
  await renderIssues()
  const active = () =>
    popup().element().querySelector("[data-active]")?.textContent
  const ends = [
    [0, "Open"],
    [1, "bug"],
    [2, "Ada"],
  ] as const
  for (const [column, first] of ends) {
    await focusCell(1, column)
    await userEvent.keyboard("{Enter}")
    await expect.poll(active).toBe(first)
    await userEvent.keyboard("{ArrowUp}")
    await expect.poll(active).toBe("Clear selection")
    await userEvent.keyboard("{ArrowDown}")
    await expect.poll(active).toBe(first)
    // a page stops at the end
    await userEvent.keyboard("{PageUp}")
    await expect.poll(active).toBe(first)
    await userEvent.keyboard("{PageDown}{PageDown}")
    await expect.poll(active).toBe("Clear selection")
    await userEvent.keyboard("{Escape}")
    await expect.element(popup()).not.toBeInTheDocument()
  }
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
  await expect.element(popup().getByRole("option")).toHaveLength(2)
  pending[1]!.resolve(["Ada", "Alan"])
  pending[0]!.resolve(people)
  await new Promise((resolve) => setTimeout(resolve, 50))
  await expect.element(popup().getByRole("option")).toHaveLength(2)
  await expect
    .element(popup().getByRole("option", { name: "Alan" }))
    .toBeInTheDocument()
  await expect.element(popup().getByText("Loading…")).not.toBeInTheDocument()

  await userEvent.keyboard("z")
  pending[3]!.resolve([])
  await expect.element(popup().getByText("No matches")).toBeInTheDocument()
  await userEvent.keyboard("{Backspace}")
  pending[4]!.resolve(["Alan", "Alonzo"])
  await expect.element(popup().getByRole("option")).toHaveLength(3)

  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(input)
    .toHaveAttribute(
      "aria-activedescendant",
      popup().getByRole("option", { name: "Alonzo" }).element().id
    )
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 2)).toHaveFocus()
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

  // Enter on an empty input saves; typed text not yet added is kept on leaving
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 3)).toHaveTextContent("ui, docs")

  await focusCell(2, 3)
  await userEvent.keyboard("new")
  await page.getByRole("button", { name: "After" }).click()
  await expect.element(popup()).not.toBeInTheDocument()

  expect(changes(transactions)).toEqual([["ui", "docs"], ["new"]])
})

test("Clear selection empties a dropdown, and Enter then goes on instead of opening it again", async () => {
  const transactions = await renderIssues()
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const clear = popup().getByRole("option", { name: "Clear selection" })
  await expect.element(clear).toBeVisible()
  await userEvent.keyboard("{End}{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 0)).toHaveFocus()
  await expect.element(cell(1, 0)).toHaveTextContent("")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(1, 1)).toHaveFocus()
  expect(popup().elements()).toHaveLength(0)

  // a multi-select stays open, so other options can be ticked
  await userEvent.keyboard("{Enter}")
  await clear.click()
  await expect
    .element(popup().getByRole("option", { selected: true }))
    .not.toBeInTheDocument()
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()

  await focusCell(1, 2)
  await userEvent.keyboard("{Enter}")
  await clear.click()
  await expect.element(popup()).not.toBeInTheDocument()
  expect(changes(transactions)).toEqual([null, [], null])
})

test("a dropdown shows its icon while edited, or always; a column can set or hide it", async () => {
  const icons = () =>
    [...document.querySelectorAll('[data-slot="data-grid-editor-icon"]')].map(
      (icon) => icon.textContent || "default"
    )
  const show = (editorIcons?: "always") => (
    <DataGrid
      aria-label="Issues"
      data={[{ a: "x", b: "x", c: "x" }]}
      columns={["a", "b", "c"].map((id) => ({
        accessorKey: id,
        header: id,
        editable: true,
        cellEditor: "select",
        editorOptions: ["x", "y"],
        editorClearable: id !== "a",
        editorIcon: id === "b" ? <b>B</b> : id === "c" ? false : undefined,
      }))}
      editorIcons={editorIcons}
    />
  )
  const { rerender } = await render(show())
  expect(icons()).toEqual([])
  await cell(1, 0).dblClick()
  await expect.poll(icons).toEqual(["default"])
  await expect.element(popup().getByRole("option")).toHaveLength(2)
  await userEvent.keyboard("{Escape}")

  await rerender(show("always"))
  await expect.poll(icons).toEqual(["default", "B"])
  await page.getByText("B", { exact: true }).click()
  await expect.element(popup()).toBeVisible()
})

test("Clear selection stays in view under a long list, and never covers the active option", async () => {
  await render(
    <DataGrid
      aria-label="Issues"
      data={[{ a: "1" }]}
      columns={[
        {
          accessorKey: "a",
          header: "a",
          editable: true,
          cellEditor: "select",
          editorOptions: Array.from({ length: 40 }, (_, n) => String(n + 1)),
        },
      ]}
    />
  )
  await cell(1, 0).dblClick()
  const clear = popup().getByRole("option", { name: "Clear selection" })
  await expect.element(clear).toBeInViewport({ ratio: 1 })
  await userEvent.keyboard("{PageDown}{PageDown}")
  const active = popup().element().querySelector("[data-active]")!
  expect(active.textContent).toBe("17")
  expect(active.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    clear.element().getBoundingClientRect().top
  )
})

test("the arrow keys still work when the options shrink while a dropdown is open", async () => {
  const gridWith = (editorOptions: string[]) => (
    <DataGrid
      aria-label="Issues"
      data={[{ a: "9" }]}
      columns={[
        {
          accessorKey: "a",
          header: "a",
          editable: true,
          cellEditor: "multiSelect",
          editorClearable: false,
          editorOptions,
        },
      ]}
    />
  )
  const screen = await render(
    gridWith(Array.from({ length: 9 }, (_, n) => String(n + 1)))
  )
  await cell(1, 0).dblClick()
  await userEvent.keyboard("{End}")
  await screen.rerender(gridWith(["1", "2", "3"]))
  // an option stays marked, as the list has no ring of its own
  await expect
    .poll(
      () => document.querySelectorAll('[role="option"][data-active]').length
    )
    .toBe(1)
  await userEvent.keyboard("{ArrowUp}")
  await expect
    .poll(() => popup().element().querySelector("[data-active]")?.textContent)
    .toBe("2")
})

test("no ring around an open dropdown's list; the active option is highlighted", async () => {
  await renderIssues()
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const list = popup().getByRole("listbox")
  await expect.element(list).toHaveFocus()
  const style = getComputedStyle(list.element())
  expect(style.outlineStyle).toBe("none")
  expect(style.boxShadow).toBe("none")
  const background = (selector: string) =>
    getComputedStyle(list.element().querySelector(selector)!).backgroundColor
  expect(background("[data-active]")).not.toBe(
    background("[role=option]:not([data-active], [data-clear])")
  )
})

test("editorPlaceholder shows in the empty input of every editor that takes typing", async () => {
  const editors = {
    text: "text",
    longText: "longText",
    date: "date",
    time: "time",
    tags: "tags",
    search: createAsyncPickerCellEditor<{ search: string }>({
      delay: 0,
      loadOptions: () => Promise.resolve(people),
    }),
  }
  await render(
    <DataGrid
      aria-label="Issues"
      data={[{ search: "Ada" }]}
      columns={Object.entries(editors).map(([id, cellEditor]) => ({
        id,
        accessorFn: (row: { search: string }) =>
          id === "search" ? row.search : null,
        header: id,
        editable: true,
        cellEditor,
        // a function gets the cell
        editorPlaceholder:
          id === "text"
            ? (cell: { column: { id: string } }) => `Type ${cell.column.id}`
            : `Type ${id}`,
        size: 90,
      }))}
      style={{ height: 300, width: 700 }}
    />
  )
  for (const [index, id] of Object.keys(editors).entries()) {
    await cell(1, index).dblClick()
    const input = page.getByPlaceholder(`Type ${id}`)
    await expect.element(input).toHaveFocus()
    await expect.element(input).toHaveValue("")
    await userEvent.keyboard("{Escape}")
    await expect.element(input).not.toBeInTheDocument()
  }
})

test("Clear selection has an icon where the options have their tick", async () => {
  await renderIssues()
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const icon = (name: string) =>
    popup()
      .getByRole("option", { name })
      .element()
      .querySelector("svg")!
      .getBoundingClientRect()
  expect(icon("Clear selection").left).toBe(icon("Open").left)
  expect(icon("Clear selection").width).toBe(icon("Open").width)
})
