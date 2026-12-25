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

import "./host-theme.css"

interface Task {
  id: string
  title: string
  notes: string
  due: Date | null
  reminder: Date | null
  start: string | null
}

const tasks: Task[] = [
  {
    id: "t1",
    title: "Plan",
    notes: "First line",
    due: new Date(2026, 11, 22),
    reminder: new Date(2026, 11, 22, 14, 30),
    start: "09:00",
  },
  {
    id: "t2",
    title: "Build",
    notes: "",
    due: new Date(2027, 0, 5),
    reminder: null,
    start: null,
  },
  {
    id: "t3",
    title: "Ship",
    notes: "Done",
    due: null,
    reminder: null,
    start: "17:15",
  },
]

const taskColumns: DataGridColumnDef<Task>[] = [
  { accessorKey: "title", header: "Title", editable: true, size: 80 },
  {
    accessorKey: "notes",
    header: "Notes",
    editable: true,
    cellEditor: "longText",
    size: 90,
  },
  {
    accessorKey: "due",
    header: "Due",
    dataType: "date",
    editable: true,
    size: 110,
  },
  {
    accessorKey: "reminder",
    header: "Reminder",
    dataType: "datetime",
    editable: true,
    size: 110,
  },
]

function Tasks({
  transactions,
  locale,
  columns = taskColumns,
}: {
  transactions: EditTransaction[]
  locale?: string
  columns?: DataGridColumnDef<Task>[]
}) {
  const [data, setData] = useState(tasks)
  return (
    <>
      <DataGrid
        aria-label="Tasks"
        locale={locale}
        data={data}
        columns={columns}
        getRowId={(task) => task.id}
        onEditTransaction={(transaction) => {
          transactions.push(transaction)
          setData((rows) =>
            applyEditTransactionToRows(rows, transaction, (row) => row.id)
          )
        }}
        style={{ height: 240, width: 400 }}
      />
      <button type="button">After</button>
    </>
  )
}

async function renderTasks(
  options: { locale?: string; columns?: DataGridColumnDef<Task>[] } = {}
) {
  const transactions: EditTransaction[] = []
  const screen = await render(
    <Tasks transactions={transactions} {...options} />
  )
  return { screen, transactions }
}

const grid = () => page.getByRole("grid", { name: "Tasks" })
const cell = (row: number, column: number) =>
  grid().getByRole("row").nth(row).getByRole("gridcell").nth(column)

const focusCell = async (row: number, column: number) => {
  await cell(row, column).click()
  await expect.element(cell(row, column)).toHaveFocus()
}

const popup = () => page.getByRole("dialog")

test("the long-text Cell Editor opens as a popup next to the cell, with Alt+Enter for new lines", async () => {
  const { transactions } = await renderTasks()
  await focusCell(1, 1)

  await userEvent.keyboard("{Enter}")
  const editor = popup().getByRole("textbox", { name: "Edit Notes" })
  await expect.element(editor).toHaveFocus()
  await expect.element(editor).toHaveValue("First line")
  expect(editor.element().tagName).toBe("TEXTAREA")

  const cellBox = () => cell(1, 1).element().getBoundingClientRect()
  const popupBox = () => popup().element().getBoundingClientRect()
  // Fluent's popup slides in
  await expect
    .poll(() => Math.abs(popupBox().top - cellBox().bottom))
    .toBeLessThan(8)
  expect(Math.abs(popupBox().left - cellBox().left)).toBeLessThan(8)

  await userEvent.keyboard("{Alt>}{Enter}{/Alt}Second line")
  await expect.element(editor).toHaveValue("First line\nSecond line")
  await expect.element(editor).toHaveFocus()

  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 1)).toHaveFocus()
  expect(transactions.map((t) => t.changes)).toEqual([
    [
      {
        rowId: "t1",
        columnId: "notes",
        oldValue: "First line",
        newValue: "First line\nSecond line",
      },
    ],
  ])
})

test("popup Cell Editors keep focus inside, and give it back to their cell", async () => {
  const { transactions } = await renderTasks()
  await focusCell(1, 1)

  await userEvent.keyboard("x")
  const editor = popup().getByRole("textbox", { name: "Edit Notes" })
  await expect.element(editor).toHaveValue("x")
  await popup().getByText("Alt+Enter adds a line").click()
  await expect.element(editor).toBeInTheDocument()
  expect(popup().element().contains(document.activeElement)).toBe(true)
  await userEvent.keyboard("{Escape}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 1)).toHaveFocus()
  await expect.element(cell(1, 1)).toHaveTextContent("First line")

  await userEvent.keyboard("{F2} more{Tab}")
  await expect.element(editor).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 1)).toHaveFocus()
  await expect.element(cell(1, 1)).toHaveTextContent("First line more")

  await focusCell(3, 1)
  await userEvent.keyboard("{Enter}!{Enter}{Shift>}{Enter}{/Shift}")
  await expect.element(cell(3, 0)).toHaveFocus()

  await focusCell(2, 1)
  await userEvent.keyboard("Draft")
  await page.getByRole("button", { name: "After" }).click()
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(2, 1)).toHaveTextContent("Draft")

  expect(transactions.map((t) => t.changes[0]?.newValue)).toEqual([
    "First line more",
    "Done!",
    "Draft",
  ])
})

test("the date Cell Editor types and shows dates in the user's locale and picks them from a calendar", async () => {
  const { transactions } = await renderTasks()
  await focusCell(1, 2)
  await expect.element(cell(1, 2)).toHaveTextContent("Dec 22, 2026")

  await userEvent.keyboard("{Enter}")
  const input = popup().getByRole("textbox", { name: "Edit Due" })
  await expect.element(input).toHaveFocus()
  await expect.element(input).toHaveValue("12/22/2026")
  const calendar = popup().getByRole("grid", { name: "December 2026" })
  await expect
    .element(calendar.getByRole("columnheader").first())
    .toHaveTextContent("Sun")
  await expect
    .element(calendar.getByRole("gridcell", { selected: true }))
    .toHaveTextContent("22")

  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(
      calendar.getByRole("button", { name: "Tuesday, December 22, 2026" })
    )
    .toHaveFocus()
  await userEvent.keyboard("{ArrowRight}{ArrowDown}{Enter}")
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(1, 2)).toHaveTextContent("Dec 30, 2026")
  await expect.element(cell(1, 2)).toHaveFocus()

  await userEvent.keyboard("{ArrowDown}{F2}")
  await expect.element(input).toHaveValue("01/05/2027")
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}2/30/2027{Enter}")
  await expect.element(input).toHaveAttribute("aria-invalid", "true")
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}2/28/27{Enter}")
  await expect.element(cell(2, 2)).toHaveTextContent("Feb 28, 2027")

  await focusCell(3, 2)
  await userEvent.keyboard("{Enter}")
  await popup().getByRole("button", { name: "Next month" }).click()
  await popup()
    .getByRole("button", { name: / 15, \d{4}$/ })
    .click()
  await expect.element(popup()).not.toBeInTheDocument()
  await expect.element(cell(3, 2)).toHaveFocus()

  expect(transactions.map((t) => t.changes[0]?.newValue)).toEqual([
    new Date(2026, 11, 30),
    new Date(2027, 1, 28),
    expect.any(Date),
  ])
  // an empty date opens on this month
  const picked = transactions[2]?.changes[0]?.newValue as Date
  expect(picked.getDate()).toBe(15)
  expect(picked.getMonth()).toBe((new Date().getMonth() + 1) % 12)
})

test("date and date-time Cell Editors follow the Grid's locale", async () => {
  const { transactions } = await renderTasks({ locale: "de-DE" })
  await focusCell(1, 2)
  await userEvent.keyboard("{Enter}")
  const due = popup().getByRole("textbox", { name: "Edit Due" })
  await expect.element(due).toHaveValue("22.12.2026")
  const calendar = popup().getByRole("grid", { name: "Dezember 2026" })
  await expect
    .element(calendar.getByRole("columnheader").first())
    .toHaveTextContent("Mo")
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}1.2.2027{Enter}")
  await expect.element(cell(1, 2)).toHaveTextContent("01.02.2027")

  await focusCell(1, 3)
  await userEvent.keyboard("{Enter}")
  const reminder = popup().getByRole("textbox", { name: "Edit Reminder" })
  await expect.element(reminder).toHaveValue("22.12.2026, 14:30")
  await userEvent.keyboard(
    "{ControlOrMeta>}a{/ControlOrMeta}23.12.2026 9:05{Enter}"
  )

  await focusCell(2, 3)
  await userEvent.keyboard("{Enter}{ArrowDown}{Enter}")

  expect(transactions.map((t) => t.changes[0]?.newValue)).toEqual([
    new Date(2027, 1, 1),
    new Date(2026, 11, 23, 9, 5),
    expect.any(Date),
  ])
})

const timeColumns: DataGridColumnDef<Task>[] = [
  { accessorKey: "title", header: "Title", size: 80 },
  {
    accessorKey: "start",
    header: "Start",
    dataType: "time",
    editable: true,
    size: 100,
  },
]

test("the time Cell Editor types times in the user's locale or picks one from a list", async () => {
  const { transactions } = await renderTasks({ columns: timeColumns })
  await expect.element(cell(1, 1)).toHaveTextContent("9:00 AM")
  await focusCell(1, 1)

  await userEvent.keyboard("{Enter}")
  const input = popup().getByRole("textbox", { name: "Edit Start" })
  await expect.element(input).toHaveValue("9:00 AM")
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}2:45 pm{Enter}")
  await expect.element(cell(1, 1)).toHaveTextContent("2:45 PM")
  await expect.element(cell(1, 1)).toHaveFocus()

  await userEvent.keyboard("{ArrowDown}{Enter}{ArrowDown}")
  const times = popup().getByRole("listbox", { name: "Times" })
  await expect
    .element(times.getByRole("option", { name: "9:00 AM" }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(times.getByRole("option", { selected: true }))
    .toHaveTextContent("9:30 AM")
  await expect.element(input).toHaveValue("9:30 AM")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell(2, 1)).toHaveTextContent("9:30 AM")

  await focusCell(3, 1)
  await userEvent.keyboard("{Enter}")
  await times.getByRole("option", { name: "6:00 PM" }).click()
  await expect.element(cell(3, 1)).toHaveTextContent("6:00 PM")
  await expect.element(cell(3, 1)).toHaveFocus()

  expect(transactions.map((t) => t.changes[0]?.newValue)).toEqual([
    "14:45",
    "09:30",
    "18:00",
  ])
})

test("the time Cell Editor follows the Grid's locale", async () => {
  const { transactions } = await renderTasks({
    columns: timeColumns,
    locale: "de-DE",
  })
  await expect.element(cell(3, 1)).toHaveTextContent("17:15")
  await focusCell(3, 1)
  await userEvent.keyboard("{Enter}")
  await expect
    .element(popup().getByRole("textbox", { name: "Edit Start" }))
    .toHaveValue("17:15")
  await expect
    .element(popup().getByRole("option", { name: "13:30" }))
    .toBeInTheDocument()
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}8.05{Enter}")
  expect(transactions.map((t) => t.changes[0]?.newValue)).toEqual(["08:05"])
})

test("a custom Cell Editor can open as a popup", async () => {
  const { transactions } = await renderTasks({
    columns: [
      {
        accessorKey: "title",
        header: "Title",
        editable: true,
        cellEditor: {
          placement: "popup",
          component: ({ label, save }) => (
            <button type="button" onClick={() => save({ value: "Picked" })}>
              {label}
            </button>
          ),
        },
      },
    ],
  })
  await focusCell(1, 0)
  await userEvent.keyboard("{Enter}")
  const button = popup().getByRole("button", { name: "Edit Title" })
  await expect.element(button).toHaveFocus()
  await expect.element(cell(1, 0)).toHaveTextContent("Plan")
  expect(grid().element().closest("[aria-hidden=true], [inert]")).toBeNull()
  await button.click()
  await expect.element(cell(1, 0)).toHaveTextContent("Picked")
  expect(transactions).toHaveLength(1)
})

test("Tab goes round inside the calendar popup, and Enter on a month button turns the page", async () => {
  await renderTasks()
  await focusCell(1, 2)
  await userEvent.keyboard("{Enter}")
  const input = popup().getByRole("textbox", { name: "Edit Due" })
  await expect.element(input).toHaveFocus()
  await userEvent.keyboard("{Tab}{Tab}")
  const next = popup().getByRole("button", { name: "Next month" })
  await expect.element(next).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await expect
    .element(popup().getByRole("grid", { name: "January 2027" }))
    .toBeVisible()
  await expect.element(next).toHaveFocus()
  await userEvent.keyboard("{Tab}{Tab}")
  await expect.element(input).toHaveFocus()
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
  await expect.element(input).not.toHaveFocus()
  expect(popup().element().contains(document.activeElement)).toBe(true)
})

test.each([
  ["longText", "a", "[data-slot=data-grid-cell-editor-textarea]"],
  ["tags", ["a"], "div:has(> input)"],
  ["date", "2026-03-04", "table"],
] as const)(
  "the %s popup is filled when the column is wide, and keeps its size when narrow",
  async (cellEditor, value, selector) => {
    await page.viewport(1000, 700)
    const sizes = async (size: number) => {
      const screen = await render(
        <DataGrid
          aria-label="Wide"
          data={[{ a: value }]}
          columns={[
            { accessorKey: "a", header: "a", editable: true, cellEditor, size },
          ]}
          // a lone column fills the Grid
          style={{ height: 300, width: size }}
        />
      )
      await page.getByRole("gridcell").first().dblClick()
      const popup = page.getByRole("dialog")
      await expect.element(popup).toBeInTheDocument()
      const box = popup.element() as HTMLElement
      const style = getComputedStyle(box)
      const inner =
        box.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight)
      const field = box.querySelector<HTMLElement>(selector)!.offsetWidth
      await screen.unmount()
      return { inner, field }
    }
    const wide = await sizes(600)
    expect(wide.inner).toBeGreaterThan(550)
    expect(Math.abs(wide.field - wide.inner)).toBeLessThanOrEqual(1)
    const narrow = await sizes(100)
    expect(narrow.inner).toBeLessThan(330)
    expect(narrow.field).toBeLessThanOrEqual(narrow.inner + 1)
  }
)
