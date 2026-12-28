import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Task {
  id: string
  name: string
  owner: string
  hours: number
}

const tasks: Task[] = [
  { id: "t1", name: "Plan", owner: "Ana", hours: 1 },
  { id: "t2", name: "Build", owner: "Ben", hours: 2 },
  { id: "t3", name: "Test", owner: "Cat", hours: 7 },
  { id: "t4", name: "Ship", owner: "Dan", hours: 9 },
]

const columns: DataGridColumnDef<Task>[] = [
  { accessorKey: "name", header: "Name", size: 160 },
  { accessorKey: "owner", header: "Owner", size: 160 },
  { accessorKey: "hours", header: "Hours", dataType: "number", size: 160 },
]

function Tasks({
  transactions = [],
  ...options
}: { transactions?: EditTransaction[] } & Partial<DataGridOptions<Task>>) {
  const [data, setData] = useState(tasks)
  return (
    <DataGrid
      aria-label="Tasks"
      data={data}
      columns={columns}
      getRowId={(task) => task.id}
      enableFillHandle
      defaultColumn={{ editable: true }}
      onEditTransaction={(transaction) => {
        transactions.push(transaction)
        setData((rows) =>
          applyEditTransactionToRows(rows, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 520 }}
      {...options}
    />
  )
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)
const header = (name: string) => page.getByRole("columnheader", { name })
const inHeader = (name: string, slot: string) =>
  header(name).element().querySelector<HTMLElement>(`[data-slot="${slot}"]`)
const column = (index: number) =>
  tasks.map((_, row) => cell(row + 1, index).element().textContent)
const selected = () =>
  document.querySelectorAll('[role="gridcell"][aria-selected="true"]').length

test("Enter sorts and goes into the header, Tab goes round its controls, and Escape comes back out", async () => {
  await render(<Tasks columnMenuTrigger="button" />)
  await cell(1, 0).click()
  await userEvent.keyboard("{ArrowUp}{Enter}")
  const sort = inHeader("Name", "data-grid-sort-button")
  const filter = inHeader("Name", "data-grid-header-filter")
  const menu = inHeader("Name", "data-grid-column-menu-button")
  expect(document.activeElement).toBe(sort)
  await expect.element(header("Name")).toHaveAttribute("aria-sort", "ascending")
  await userEvent.keyboard("{Enter}")
  await expect
    .element(header("Name"))
    .toHaveAttribute("aria-sort", "descending")
  await userEvent.keyboard("{Tab}")
  expect(document.activeElement).toBe(filter)
  await userEvent.keyboard("{Tab}")
  expect(document.activeElement).toBe(menu)
  await userEvent.keyboard("{Tab}")
  expect(document.activeElement).toBe(sort)
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
  expect(document.activeElement).toBe(menu)
  await userEvent.keyboard("{Escape}")
  await expect.element(header("Name")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(header("Owner")).toHaveFocus()
})

test("a filter or menu opened inside a header gives focus back to its button", async () => {
  await render(<Tasks columnMenuTrigger="button" />)
  await cell(1, 0).click()
  await userEvent.keyboard("{ArrowUp}{Enter}{Tab}{Enter}")
  const dialog = page.getByRole("dialog", { name: "Filter Name" })
  await expect.element(dialog).toBeVisible()
  await userEvent.keyboard("{Escape}")
  await expect.element(dialog).not.toBeInTheDocument()
  const active = () => document.activeElement?.getAttribute("data-slot")
  await expect.poll(active).toBe("data-grid-header-filter")

  await userEvent.keyboard("{Tab}{Enter}")
  await expect.element(page.getByRole("menu").first()).toBeVisible()
  await userEvent.keyboard("{Escape}")
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument()
  await expect.poll(active).toBe("data-grid-column-menu-button")
})

test("Enter on a column that can't be sorted goes to its first button", async () => {
  await render(<Tasks enableSorting={false} />)
  await cell(1, 0).click()
  await userEvent.keyboard("{ArrowUp}{Enter}")
  expect(document.activeElement).toBe(
    inHeader("Name", "data-grid-header-filter")
  )
  await expect.element(header("Name")).not.toHaveAttribute("aria-sort")
})

test("Space on a header never sorts", async () => {
  await render(<Tasks />)
  await cell(1, 0).click()
  await userEvent.keyboard("{ArrowUp}{ }")
  await userEvent.keyboard("{Escape}")
  await expect.element(header("Name")).not.toHaveAttribute("aria-sort")
})

test("Alt+Shift+arrows fill from the Focused Cell when let go, as one undo step", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await cell(1, 0).click()
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}")
  expect(transactions).toHaveLength(0)
  await userEvent.keyboard("{ArrowUp}{/Shift}{/Alt}")
  await expect.poll(() => column(0)).toEqual(["Plan", "Plan", "Plan", "Ship"])
  expect(transactions).toHaveLength(1)
  await expect.element(cell(1, 0)).toHaveFocus()
  await userEvent.keyboard("{Control>}z{/Control}")
  await expect.poll(() => column(0)).toEqual(["Plan", "Build", "Test", "Ship"])
})

test("Alt+Shift+arrows fill upwards and sideways", async () => {
  await render(<Tasks />)
  await cell(3, 1).click()
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowUp}{ArrowUp}{/Shift}{/Alt}")
  await expect.poll(() => column(1)).toEqual(["Cat", "Cat", "Cat", "Dan"])
  await cell(4, 1).click()
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}")
  await expect.element(cell(4, 0)).toHaveTextContent("Dan")
})

test("a keyboard fill continues a series, and Escape drops it", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await cell(1, 2).click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{Escape}{/Shift}{/Alt}")
  expect(transactions).toHaveLength(0)
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{ArrowDown}{/Shift}{/Alt}")
  await expect.poll(() => column(2)).toEqual(["1", "2", "3", "4"])
})

test("without the Fill Handle, Alt+Shift+arrows change nothing", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} enableFillHandle={false} />)
  await cell(1, 0).click()
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}")
  expect(transactions).toHaveLength(0)
})

test.each(["Control", "Meta"])(
  "%s+D and %s+R on one cell copy the cell above and before it",
  async (modifier) => {
    const transactions: EditTransaction[] = []
    await render(<Tasks transactions={transactions} />)
    await cell(2, 0).click()
    await userEvent.keyboard(`{${modifier}>}d{/${modifier}}`)
    await expect.element(cell(2, 0)).toHaveTextContent("Plan")
    await cell(3, 1).click()
    await userEvent.keyboard(`{${modifier}>}r{/${modifier}}`)
    await expect.element(cell(3, 1)).toHaveTextContent("Test")
    // a number column takes no text from its neighbour
    await cell(3, 2).click()
    await userEvent.keyboard(`{${modifier}>}r{/${modifier}}`)
    expect(transactions).toHaveLength(2)
  }
)

test.each(["Delete", "Backspace"])(
  "%s empties the Cell Range as one undo step",
  async (key) => {
    const transactions: EditTransaction[] = []
    await render(<Tasks transactions={transactions} />)
    await cell(1, 0).click()
    await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}")
    await userEvent.keyboard(`{${key}}`)
    await expect.poll(() => column(0)).toEqual(["", "", "Test", "Ship"])
    await expect.poll(() => column(1)).toEqual(["", "", "Cat", "Dan"])
    expect(transactions).toHaveLength(1)
    expect(transactions[0]?.source).toBe("clear")
  }
)

test("Shift+Space selects whole rows, and Ctrl/Cmd+A every cell", async () => {
  await render(<Tasks />)
  await cell(2, 1).click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await userEvent.keyboard("{Shift>}{ }{/Shift}")
  await expect.poll(selected).toBe(6)
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}")
  await expect.poll(selected).toBe(12)
})

test("Ctrl/Cmd+Enter writes the edited value to the Cell Range's cells of the same type", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await cell(1, 1).click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}")
  await userEvent.keyboard("Eve{ControlOrMeta>}{Enter}{/ControlOrMeta}")
  await expect.poll(() => column(1)).toEqual(["Eve", "Eve", "Cat", "Dan"])
  expect(column(2)).toEqual(["1", "2", "7", "9"])
  expect(transactions).toHaveLength(1)
  await expect.element(cell(1, 1)).toHaveFocus()
})

test("Alt+ArrowDown opens the cell menu", async () => {
  await render(<Tasks />)
  await cell(1, 0).click()
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
  await expect.element(page.getByRole("menu").first()).toBeVisible()
})

test("columns that can't be selected keep their values when the Cell Range around them changes", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <Tasks
      transactions={transactions}
      columns={[
        { accessorKey: "id", header: "Id" },
        { accessorKey: "name", header: "Name", enableCellSelection: false },
        { accessorKey: "owner", header: "Owner" },
      ]}
    />
  )
  await cell(1, 0).click()
  await userEvent.keyboard("{Shift>} {/Shift}")
  await userEvent.keyboard("{Delete}")
  await expect.poll(() => transactions.length).toBe(1)
  expect(transactions[0]?.changes.map(({ columnId }) => columnId)).toEqual([
    "id",
    "owner",
  ])
})

test("a keyboard fill goes on until Alt or Shift is really up", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await cell(1, 0).click()
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}")
  // one of two Shift keys goes up
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keyup", {
      key: "Shift",
      altKey: true,
      shiftKey: true,
      bubbles: true,
    })
  )
  await userEvent.keyboard("{ArrowDown}{/Shift}{/Alt}")
  await expect.poll(() => column(0)).toEqual(["Plan", "Plan", "Plan", "Ship"])
  expect(transactions).toHaveLength(1)
})
