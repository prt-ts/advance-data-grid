import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { createGridFormulas } from "@prt-ts/advance-data-grid/formulas"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Line {
  id: string
  item: string
  price: number
  quantity: number
  total: number | string | null
}

const ref = (column: string, row: string) =>
  `REF(COLUMN("${column}"),ROW("${row}"))`

const lines: Line[] = [
  {
    id: "a",
    item: "Pens",
    price: 2,
    quantity: 3,
    total: `=${ref("price", "a")}*${ref("quantity", "a")}`,
  },
  {
    id: "b",
    item: "Paper",
    price: 5,
    quantity: 4,
    total: `=${ref("price", "b")}*${ref("quantity", "b")}`,
  },
  { id: "c", item: "Ink", price: 10, quantity: 1, total: null },
]

const columns: DataGridColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item", editable: true },
  { accessorKey: "price", header: "Price", dataType: "number", editable: true },
  { accessorKey: "quantity", header: "Qty", dataType: "number" },
  {
    accessorKey: "total",
    header: "Total",
    dataType: "number",
    editable: true,
    enableFormulas: true,
  },
]

const formulas = createGridFormulas({
  functions: {
    DOUBLE: (value) => Number(value) * 2,
  },
})

type HostOptions = Partial<
  Pick<DataGridOptions<Line>, "state" | "text" | "editMode">
>

function Lines({
  transactions,
  options,
  rows = lines,
}: {
  transactions: EditTransaction[]
  options?: HostOptions
  rows?: Line[]
}) {
  const [data, setData] = useState(rows)
  return (
    <DataGrid
      aria-label="Order lines"
      data={data}
      columns={columns}
      formulas={formulas}
      getRowId={(line) => line.id}
      onEditTransaction={(transaction) => {
        transactions.push(transaction)
        setData((current) =>
          applyEditTransactionToRows(current, transaction, (line) => line.id)
        )
      }}
      style={{ height: 300, width: 400 }}
      defaultColumn={{ size: 90 }}
      {...options}
    />
  )
}

async function renderLines(options?: HostOptions, rows?: Line[]) {
  const transactions: EditTransaction[] = []
  const screen = await render(
    <Lines transactions={transactions} options={options} rows={rows} />
  )
  return { screen, transactions }
}

const row = (item: string) => page.getByRole("row").filter({ hasText: item })
const totalOf = (item: string) => row(item).getByRole("gridcell").nth(3)
const editor = () => page.getByRole("textbox")
const items = () =>
  page
    .getByRole("row")
    .elements()
    .slice(1)
    .map((element) => element.querySelector('[role="gridcell"]')?.textContent)

async function typeInto(cell: ReturnType<typeof totalOf>, text: string) {
  await cell.dblClick()
  await expect.element(editor()).toHaveFocus()
  await userEvent.clear(editor())
  await userEvent.type(editor(), `${text}{Enter}`)
  await expect.element(editor()).not.toBeInTheDocument()
}

test("a formula-enabled column shows the result of a stored formula", async () => {
  await renderLines()

  await expect.element(totalOf("Pens")).toHaveTextContent("6")
  await expect.element(totalOf("Paper")).toHaveTextContent("20")
})

test("typing a formula shows its result and stores references by column id and row id", async () => {
  const { transactions } = await renderLines()

  await typeInto(totalOf("Ink"), "=B3*C3+1")

  await expect.element(totalOf("Ink")).toHaveTextContent("11")
  expect(transactions.at(-1)).toEqual({
    source: "edit",
    changes: [
      {
        rowId: "c",
        columnId: "total",
        oldValue: null,
        newValue: `=${ref("price", "c")}*${ref("quantity", "c")}+1`,
      },
    ],
  })
})

test("editing a formula cell shows the formula, and dependent cells recalculate after an Edit Transaction", async () => {
  await renderLines()

  await totalOf("Paper").dblClick()
  await expect.element(editor()).toHaveValue("=B2*C2")
  await userEvent.keyboard("{Escape}")

  await typeInto(row("Paper").getByRole("gridcell").nth(1), "7")

  await expect.element(totalOf("Paper")).toHaveTextContent("28")
})

test("ranges become the rows they covered, and formulas can use other formulas", async () => {
  const { transactions } = await renderLines()

  await typeInto(totalOf("Ink"), "=SUM(D1:D2)")

  await expect.element(totalOf("Ink")).toHaveTextContent("26")
  expect(transactions.at(-1)?.changes[0]?.newValue).toBe(
    '=SUM(REF(COLUMN("total"),ROWS("a","b")))'
  )
  await totalOf("Ink").dblClick()
  await expect.element(editor()).toHaveValue("=SUM(D1:D2)")
})

test("columns without enableFormulas keep text starting with = as text", async () => {
  const { transactions } = await renderLines()

  await typeInto(row("Pens").getByRole("gridcell").nth(0), "=1+1")

  await expect
    .element(row("=1+1").getByRole("gridcell").nth(0))
    .toHaveTextContent("=1+1")
  expect(transactions.at(-1)?.changes[0]?.newValue).toBe("=1+1")
})

test("references follow rows by row id through sorting", async () => {
  const sorted: HostOptions = {
    state: { sorting: [{ id: "price", desc: true }] },
  }
  const transactions: EditTransaction[] = []
  const screen = await render(
    <Lines transactions={transactions} options={sorted} />
  )
  await expect.poll(items).toEqual(["Ink", "Paper", "Pens"])

  // row 3 on screen is Pens
  await typeInto(totalOf("Ink"), "=B3*10")
  await expect.element(totalOf("Ink")).toHaveTextContent("20")
  await expect.element(totalOf("Pens")).toHaveTextContent("6")

  await screen.rerender(
    <Lines transactions={transactions} options={{ state: { sorting: [] } }} />
  )
  await expect.poll(items).toEqual(["Pens", "Paper", "Ink"])
  await expect.element(totalOf("Ink")).toHaveTextContent("20")
  await totalOf("Ink").dblClick()
  await expect.element(editor()).toHaveValue("=B1*10")
})

test("references follow rows by row id through filtering", async () => {
  const transactions: EditTransaction[] = []
  const screen = await render(<Lines transactions={transactions} />)
  await typeInto(totalOf("Ink"), "=SUM(D1:D2)")

  await screen.rerender(
    <Lines
      transactions={transactions}
      options={{ state: { columnFilters: [{ id: "item", value: "Ink" }] } }}
    />
  )
  await expect.poll(items).toEqual(["Ink"])
  await expect.element(totalOf("Ink")).toHaveTextContent("26")

  // the rows it uses are filtered out, so the editor keeps their ids
  await totalOf("Ink").dblClick()
  await expect
    .element(editor())
    .toHaveValue('=SUM(REF(COLUMN("total"),ROWS("a","b")))')
})

test("formula errors are shown on the cell with a message from the text table", async () => {
  await renderLines({
    text: { formulaErrorDivideByZero: "Division durch null" },
  })

  await typeInto(totalOf("Ink"), "=B3/0")
  await expect.element(totalOf("Ink")).toHaveTextContent("#DIV/0!")
  await expect
    .element(totalOf("Ink"))
    .toHaveAccessibleDescription("Division durch null")

  await typeInto(totalOf("Ink"), "=D3+1")
  await expect.element(totalOf("Ink")).toHaveTextContent("#CYCLE!")
  await expect
    .element(totalOf("Ink"))
    .toHaveAccessibleDescription("The formula refers back to its own cell")

  await typeInto(totalOf("Ink"), "=NOPE(1)")
  await expect.element(totalOf("Ink")).toHaveTextContent("#NAME?")
})

test("custom functions registered with createGridFormulas can be used", async () => {
  await renderLines()

  await typeInto(totalOf("Ink"), "=DOUBLE(B3)")

  await expect.element(totalOf("Ink")).toHaveTextContent("20")
})

test("pasting a formula stores references by column id and row id", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <DataGrid
      aria-label="Notes"
      data={[{ id: "a", price: 4, note: "" }]}
      columns={[
        { accessorKey: "price", header: "Price", dataType: "number" },
        {
          accessorKey: "note",
          header: "Note",
          editable: true,
          enableFormulas: true,
        },
      ]}
      formulas={formulas}
      getRowId={(note) => note.id}
      onEditTransaction={(transaction) => transactions.push(transaction)}
      style={{ height: 300, width: 400 }}
    />
  )
  const note = page.getByRole("gridcell").nth(1)
  await note.click()
  await expect.element(note).toHaveFocus()

  const data = new DataTransfer()
  data.setData("text/plain", "=A1*2")
  document.activeElement!.dispatchEvent(
    new ClipboardEvent("paste", {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
    })
  )

  await expect.poll(() => transactions.length).toBe(1)
  expect(transactions[0]!.changes[0]!.newValue).toBe(`=${ref("price", "a")}*2`)
})

test("Row Editing Mode stores a typed formula's references by id", async () => {
  const { transactions } = await renderLines({ editMode: "row" })
  const input = page.getByRole("textbox", { name: "Edit Total" })

  await totalOf("Pens").dblClick()
  await expect.element(input).toHaveFocus()
  await expect.element(input).toHaveValue("=B1*C1")
  await userEvent.fill(input, "=B1*C1+1")
  await userEvent.keyboard("{Enter}")

  await expect.element(totalOf("Pens")).toHaveTextContent("7")
  const stored = `=${ref("price", "a")}*${ref("quantity", "a")}`
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        {
          rowId: "a",
          columnId: "total",
          oldValue: stored,
          newValue: `${stored}+1`,
        },
      ],
    },
  ])
})
