import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Item {
  id: string
  before: string
  value: unknown
  after: string
}

type ValueColumn = Partial<DataGridColumnDef<Item, unknown>>

// reads its value as a list without a check, as an app's own cell does
const list: ValueColumn = {
  cell: ({ getValue }) => (getValue() as string[]).map((x) => x).join(" + "),
}
const options = ["Online", "Retail"]
const day = new Date(2026, 0, 5)
const otherDay = new Date(2026, 1, 9)

const kinds: [name: string, a: unknown, b: unknown, column: ValueColumn][] = [
  ["text", "Lamp", "Desk", {}],
  ["longText", "Lamp", "Desk", { cellEditor: "longText" }],
  ["number", 1, 5, { dataType: "number" }],
  ["currency", 1, 5, { dataType: "currency" }],
  ["percent", 0.1, 0.5, { dataType: "percent" }],
  ["date", day, otherDay, { dataType: "date" }],
  ["datetime", day, otherDay, { dataType: "datetime" }],
  ["time", "08:00", "09:30", { dataType: "time" }],
  ["checkbox", true, false, { dataType: "boolean" }],
  ["switch", true, false, { dataType: "boolean", cellEditor: "switch" }],
  ["rating", 1, 5, { dataType: "number", cellEditor: "rating" }],
  ["colour", "#e11d48", "#2563eb", { cellEditor: "colour" }],
  [
    "select",
    "Online",
    "Retail",
    { dataType: "select", editorOptions: options },
  ],
  [
    "multiSelect",
    ["Online", "Retail"],
    ["Retail"],
    { ...list, cellEditor: "multiSelect", editorOptions: options },
  ],
  ["tags", ["new", "sale"], ["old"], { ...list, cellEditor: "tags" }],
]

function Items({
  a,
  b,
  column,
  transactions,
}: {
  a: unknown
  b: unknown
  column: ValueColumn
  transactions: EditTransaction[]
}) {
  const [data, setData] = useState<Item[]>([
    { id: "1", before: "Zed", value: a, after: "x" },
    { id: "2", before: "Yak", value: b, after: "y" },
    { id: "3", before: "Xis", value: b, after: "z" },
  ])
  const [columns] = useState(
    () =>
      [
        { accessorKey: "before", header: "Before" },
        { accessorKey: "value", header: "Value", ...column },
        { accessorKey: "after", header: "After" },
      ] as DataGridColumnDef<Item>[]
  )
  return (
    <DataGrid
      aria-label="Items"
      data={data}
      columns={columns}
      getRowId={(row) => row.id}
      enableFillHandle
      defaultColumn={{ editable: true }}
      onEditTransaction={(transaction) => {
        transactions.push(transaction)
        setData((rows) =>
          applyEditTransactionToRows(rows, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 700 }}
    />
  )
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)
const paste = (text: string) => {
  const clipboardData = new DataTransfer()
  clipboardData.setData("text/plain", text)
  document.activeElement!.dispatchEvent(
    new ClipboardEvent("paste", {
      clipboardData,
      bubbles: true,
      cancelable: true,
    })
  )
}

test.each(kinds)(
  "%s cells take every editing shortcut",
  async (_name, a, b, column) => {
    const transactions: EditTransaction[] = []
    await render(
      <Items a={a} b={b} column={column} transactions={transactions} />
    )
    const isList = Array.isArray(a)
    const empty = isList ? [] : typeof a === "boolean" ? false : null
    const last = () => transactions.at(-1)?.changes.map((c) => c.newValue)
    const steps = async (count: number) => {
      await expect.poll(() => transactions.length).toBe(count)
    }

    for (const key of ["Delete", "Backspace"]) {
      transactions.length = 0
      await cell(1, 1).click()
      await userEvent.keyboard(`{${key}}`)
      await steps(1)
      expect(last()).toEqual([empty])
      // an empty cell stays as it is
      await userEvent.keyboard(`{${key}}`)
      await userEvent.keyboard("{Control>}z{/Control}")
      await steps(2)
      expect(last()).toEqual([a])
    }

    // from the cell above
    transactions.length = 0
    await cell(2, 1).click()
    await userEvent.keyboard("{Control>}d{/Control}")
    await steps(1)
    expect(last()).toEqual([a])

    // by the keyboard fill
    await cell(2, 1).click()
    await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}")
    await steps(2)
    expect(last()).toEqual([a])

    // pasting nothing empties, and the whole grid can be cleared
    await cell(1, 1).click()
    paste("\t")
    await steps(3)
    expect(last()?.[0]).toEqual(isList ? [] : null)
    await userEvent.keyboard("{Control>}a{/Control}{Delete}")
    await steps(4)
    await expect.element(cell(3, 0)).toHaveTextContent("")
    await expect.element(page.getByRole("grid")).toBeVisible()

    // an empty cell still opens and closes its editor
    await cell(1, 1).click()
    // a checkbox or switch has no editor to open
    if (typeof a !== "boolean") await userEvent.keyboard("{F2}{Escape}")
    await expect.element(cell(1, 1)).toHaveFocus()
  }
)

const lists = kinds.filter(([, a]) => Array.isArray(a))

test.each(lists)(
  "%s cells take lists only, by paste, fill, cut and Ctrl+Enter",
  async (name, a, b, column) => {
    const transactions: EditTransaction[] = []
    await render(
      <Items a={a} b={b} column={column} transactions={transactions} />
    )
    const last = () => transactions.at(-1)?.changes.map((c) => c.newValue)
    const words = name === "tags" ? ["fresh", "red"] : ["Online", "Retail"]

    await cell(2, 1).click()
    paste(words.join(", "))
    await expect.poll(last).toEqual([words])
    paste("")
    if (name === "multiSelect") paste("Nowhere")
    expect(transactions).toHaveLength(1)

    // text beside it doesn't fill into it, nor its list into text
    await cell(3, 0).click()
    await userEvent.keyboard("{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}")
    await cell(3, 1).click()
    await userEvent.keyboard("{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}")
    await cell(3, 1).click()
    await userEvent.keyboard("{Control>}r{/Control}")
    await cell(3, 0).click()
    await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}")
    await userEvent.keyboard("{Control>}r{/Control}")
    await expect.poll(() => transactions.length).toBe(2)
    expect(transactions[1]?.changes).toMatchObject([
      { columnId: "after", newValue: "Xis" },
    ])

    // an edit saved to the whole row reaches the text cells only
    await cell(1, 0).click()
    await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}")
    await userEvent.keyboard("new{Control>}{Enter}{/Control}")
    await expect.poll(() => transactions.length).toBe(3)
    expect(transactions[2]?.changes.map((c) => c.columnId)).toEqual([
      "before",
      "after",
    ])
  }
)

test("Delete leaves a column that must always have a value alone", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <Items
      a="Online"
      b="Retail"
      column={{
        dataType: "select",
        editorOptions: options,
        editorClearable: false,
      }}
      transactions={transactions}
    />
  )
  await cell(1, 0).click()
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}{Delete}")
  await expect.poll(() => transactions.length).toBe(1)
  expect(transactions[0]?.changes.map((c) => c.columnId)).toEqual(["before"])
  await expect.element(cell(1, 1)).toHaveTextContent("Online")
})

type Conversion = [from: string, value: unknown, to: string, result: unknown]
const conversions: Conversion[] = [
  ["number", 12.345, "currency", 12.345],
  ["currency", 12.345, "percent", 12.345],
  ["text", "42", "number", 42],
  ["text", "Yes", "boolean", true],
  ["text", "Lamp", "number", undefined],
  ["text", "Lamp", "boolean", undefined],
  ["text", "Lamp", "date", undefined],
  ["boolean", true, "number", undefined],
  ["boolean", true, "text", "Yes"],
  ["number", 7, "text", "7"],
  ["text", "Lamp", "time", undefined],
  ["number", null, "boolean", null],
]

test.each(conversions)(
  "filling %s %s into %s gives %s",
  async (from, value, to, result) => {
    const transactions: EditTransaction[] = []
    const old = to === "boolean" ? false : to === "text" ? "old" : null
    const fill = async () => {
      await cell(1, 0).click()
      await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}")
      await userEvent.keyboard("{Control>}r{/Control}")
      await cell(1, 0).click()
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}")
    }
    await render(
      <DataGrid
        aria-label="Items"
        data={[{ id: "1", from: value, to: old }]}
        columns={
          [
            { accessorKey: "from", dataType: from },
            { accessorKey: "to", dataType: to },
          ] as DataGridColumnDef<{ id: string; from: unknown; to: unknown }>[]
        }
        getRowId={(row) => row.id}
        enableFillHandle
        defaultColumn={{ editable: true }}
        onEditTransaction={(transaction) => transactions.push(transaction)}
        style={{ height: 200, width: 500 }}
      />
    )
    await fill()
    // the rows stay as they are, so both ways to fill report the change
    const values = transactions.map((t) => t.changes.map((c) => c.newValue))
    expect(values).toEqual(result === undefined ? [] : [[result], [result]])
  }
)
