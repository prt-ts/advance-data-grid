import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Task {
  id: string
  name: string
  hours: number
  due: Date
  locked?: boolean
}

const tasks: Task[] = [
  { id: "t1", name: "Plan", hours: 2, due: new Date(2026, 0, 31) },
  { id: "t2", name: "Build", hours: 4, due: new Date(2026, 1, 28) },
  { id: "t3", name: "Test", hours: 0, due: new Date(2026, 0, 1) },
  { id: "t4", name: "Ship", hours: 0, due: new Date(2026, 0, 1), locked: true },
  { id: "t5", name: "Rest", hours: 0, due: new Date(2026, 0, 1) },
]

const columns: DataGridColumnDef<Task>[] = [
  { accessorKey: "name", header: "Name", size: 90 },
  { accessorKey: "hours", header: "Hours", dataType: "number", size: 70 },
  {
    accessorKey: "due",
    header: "Due",
    dataType: "date",
    cellEditor: "text",
    size: 130,
  },
]

function Tasks({
  transactions,
  data: initial = tasks,
  enableFillHandle = true,
  initialState,
}: {
  transactions: EditTransaction[]
  data?: Task[]
  enableFillHandle?: boolean
  initialState?: DataGridOptions<Task>["initialState"]
}) {
  const [data, setData] = useState(initial)
  return (
    <DataGrid
      aria-label="Tasks"
      data={data}
      columns={columns}
      getRowId={(task) => task.id}
      enableFillHandle={enableFillHandle}
      initialState={initialState}
      defaultColumn={{ editable: (cell) => !cell.row.original.locked }}
      onEditTransaction={(transaction) => {
        transactions.push(transaction)
        setData((rows) =>
          applyEditTransactionToRows(rows, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 320 }}
    />
  )
}

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

const handleCell = () =>
  document
    .querySelector('[data-slot="data-grid-fill-handle"]')
    ?.closest('[role="gridcell"]')

const fillHandle = () =>
  page.elementLocator(
    document.querySelector('[data-slot="data-grid-fill-handle"]')!
  )

async function drag(from: Locator, to: Locator) {
  await userEvent.pointer([
    { target: from, keys: "[MouseLeft>]" },
    { target: to },
    { target: to, keys: "[/MouseLeft]" },
  ])
}

async function dragFillHandle(from: Locator, to: Locator) {
  await expect.poll(handleCell).toBe(from.element())
  await drag(fillHandle(), to)
}

test("the Fill Handle sits on the end corner of the last Cell Range and only when enabled", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await cell(1, 1).click()
  await expect.poll(handleCell).toBe(cell(1, 1).element())

  await drag(cell(1, 0), cell(2, 1))
  await expect.poll(handleCell).toBe(cell(2, 1).element())
  expect(
    document.querySelectorAll('[data-slot="data-grid-fill-handle"]')
  ).toHaveLength(1)
})

test("no Fill Handle unless enableFillHandle is set", async () => {
  await render(<Tasks transactions={[]} enableFillHandle={false} />)
  await cell(1, 1).click()
  await expect.element(cell(1, 1)).toHaveFocus()
  expect(
    document.querySelector('[data-slot="data-grid-fill-handle"]')
  ).toBeNull()
})

test("dragging down continues a number series and copies text, as one undoable fill", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await drag(cell(1, 0), cell(2, 1))
  await dragFillHandle(cell(2, 1), cell(5, 1))

  await expect.element(cell(3, 1)).toHaveTextContent("6")
  await expect.element(cell(5, 1)).toHaveTextContent("10")
  await expect.element(cell(3, 0)).toHaveTextContent("Plan")
  await expect.element(cell(5, 0)).toHaveTextContent("Plan")
  // the locked row is skipped, but the series still counts it
  await expect.element(cell(4, 0)).toHaveTextContent("Ship")
  await expect.element(cell(4, 1)).toHaveTextContent("0")

  expect(transactions).toEqual([
    {
      source: "fill",
      changes: [
        { rowId: "t3", columnId: "name", oldValue: "Test", newValue: "Plan" },
        { rowId: "t5", columnId: "name", oldValue: "Rest", newValue: "Plan" },
        { rowId: "t3", columnId: "hours", oldValue: 0, newValue: 6 },
        { rowId: "t5", columnId: "hours", oldValue: 0, newValue: 10 },
      ],
    },
  ])
  await expect.element(cell(5, 1)).toHaveAttribute("aria-selected", "true")

  await userEvent.keyboard("{Control>}z{/Control}")
  await expect.element(cell(3, 1)).toHaveTextContent("0")
  await expect.element(cell(3, 0)).toHaveTextContent("Test")
  await expect.element(cell(5, 0)).toHaveTextContent("Rest")
  expect(transactions).toHaveLength(2)
  expect(transactions[1]!.source).toBe("undo")
})

test("dates continue by month or by day when the source has a steady step", async () => {
  const transactions: EditTransaction[] = []
  const data: Task[] = [
    { id: "a", name: "A", hours: 1, due: new Date(2026, 0, 15) },
    { id: "b", name: "B", hours: 1, due: new Date(2026, 1, 15) },
    { id: "c", name: "C", hours: 1, due: new Date(2026, 0, 1) },
    { id: "d", name: "D", hours: 1, due: new Date(2026, 0, 1) },
  ]
  await render(<Tasks transactions={transactions} data={data} />)
  await drag(cell(1, 2), cell(2, 2))
  await dragFillHandle(cell(2, 2), cell(4, 2))

  await expect.element(cell(3, 2)).toHaveTextContent("Mar 15, 2026")
  await expect.element(cell(4, 2)).toHaveTextContent("Apr 15, 2026")
  expect(transactions[0]!.changes.map((change) => change.newValue)).toEqual([
    new Date(2026, 2, 15),
    new Date(2026, 3, 15),
  ])
})

test("dragging up, left and right fills in that direction; one value repeats", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)

  await cell(3, 1).click()
  await dragFillHandle(cell(3, 1), cell(1, 1))
  expect(transactions.at(-1)).toEqual({
    source: "fill",
    changes: [
      { rowId: "t1", columnId: "hours", oldValue: 2, newValue: 0 },
      { rowId: "t2", columnId: "hours", oldValue: 4, newValue: 0 },
    ],
  })
  await expect.element(cell(1, 1)).toHaveTextContent("0")

  await cell(5, 1).click()
  await dragFillHandle(cell(5, 1), cell(5, 0))
  expect(transactions.at(-1)).toEqual({
    source: "fill",
    changes: [{ rowId: "t5", columnId: "name", oldValue: "Rest", newValue: 0 }],
  })

  await cell(2, 0).click()
  await dragFillHandle(cell(2, 0), cell(2, 1))
  expect(transactions.at(-1)).toEqual({
    source: "fill",
    changes: [
      { rowId: "t2", columnId: "hours", oldValue: 0, newValue: "Build" },
    ],
  })
})

test("Escape cancels a Fill Handle drag", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await cell(1, 1).click()
  await expect.poll(handleCell).toBe(cell(1, 1).element())
  await userEvent.pointer([
    { target: fillHandle(), keys: "[MouseLeft>]" },
    { target: cell(3, 1) },
  ])
  await expect
    .poll(
      () =>
        document.querySelectorAll('[data-slot="data-grid-fill-preview"]').length
    )
    .toBe(3)
  await userEvent.keyboard("{Escape}")
  await userEvent.pointer([{ target: cell(3, 1), keys: "[/MouseLeft]" }])
  await expect
    .poll(
      () =>
        document.querySelectorAll('[data-slot="data-grid-fill-preview"]').length
    )
    .toBe(0)
  expect(transactions).toEqual([])
})

test("text ending in a steady number continues as a series", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <Tasks
      transactions={transactions}
      data={tasks.map((task, i) =>
        i < 2 ? { ...task, name: `Item ${i * 2 + 1}` } : task
      )}
    />
  )
  await drag(cell(1, 0), cell(2, 0))
  await dragFillHandle(cell(2, 0), cell(3, 0))
  await expect.element(cell(3, 0)).toHaveTextContent("Item 5")
})

test("Ctrl+D copies the top row of the Cell Range down it and Ctrl+R the first column across", async () => {
  const transactions: EditTransaction[] = []
  await render(<Tasks transactions={transactions} />)
  await drag(cell(1, 0), cell(3, 1))
  await userEvent.keyboard("{Control>}d{/Control}")
  await expect.element(cell(2, 0)).toHaveTextContent("Plan")
  await expect.element(cell(3, 0)).toHaveTextContent("Plan")
  await expect.element(cell(3, 1)).toHaveTextContent("2")
  expect(transactions.at(-1)?.source).toBe("fill")
  expect(transactions.at(-1)?.changes).toHaveLength(4)

  // a single column has nothing to its right to fill
  await drag(cell(5, 1), cell(4, 1))
  await userEvent.keyboard("{Control>}r{/Control}")
  expect(transactions).toHaveLength(1)
})

test("Ctrl+R copies the first column of the Cell Range across it", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <DataGrid
      aria-label="Pairs"
      data={[{ id: "a", left: "L", right: "R" }]}
      columns={[
        { accessorKey: "left", header: "Left", editable: true },
        { accessorKey: "right", header: "Right", editable: true },
      ]}
      getRowId={(pair) => pair.id}
      enableFillHandle
      editOwnership="uncontrolled"
      onEditTransaction={(transaction) => transactions.push(transaction)}
      style={{ height: 200, width: 320 }}
    />
  )
  await drag(cell(1, 0), cell(1, 1))
  await userEvent.keyboard("{Control>}r{/Control}")
  await expect.element(cell(1, 1)).toHaveTextContent("L")
  expect(transactions).toEqual([
    {
      source: "fill",
      changes: [
        { rowId: "a", columnId: "right", oldValue: "R", newValue: "L" },
      ],
    },
  ])
})

test("dragging the Fill Handle past the grid's edge scrolls it and keeps filling", async () => {
  const transactions: EditTransaction[] = []
  const many: Task[] = Array.from({ length: 80 }, (_, i) => ({
    id: `m${i}`,
    name: `Task ${i}`,
    hours: i < 2 ? i + 1 : 0,
    due: new Date(2026, 0, 1),
  }))
  await render(<Tasks transactions={transactions} data={many} />)
  const scroller = page.getByRole("grid", { name: "Tasks" }).element()
  const box = scroller.getBoundingClientRect()
  await drag(cell(1, 1), cell(2, 1))
  await expect.poll(handleCell).toBe(cell(2, 1).element())

  const body = page.elementLocator(document.body)
  await userEvent.pointer([{ target: fillHandle(), keys: "[MouseLeft>]" }])
  await userEvent.pointer([
    { target: body, coords: { x: box.left + 100, y: box.bottom - 40 } },
  ])
  await userEvent.pointer([
    { target: body, coords: { x: box.left + 100, y: box.bottom + 30 } },
  ])
  // scrolls a step per frame, so slow machines need more than the default second
  await expect
    .poll(() => scroller.scrollTop, { timeout: 10_000 })
    .toBeGreaterThan(300)
  await userEvent.pointer([
    {
      target: body,
      coords: { x: box.left + 100, y: box.bottom + 30 },
      keys: "[/MouseLeft]",
    },
  ])

  await expect.poll(() => transactions.length).toBe(1)
  const filled = transactions[0]!.changes.map((change) => change.rowId)
  expect(filled.length).toBeGreaterThan(10)
  expect(transactions[0]!.changes[0]).toMatchObject({
    rowId: "m2",
    newValue: 3,
  })
})

test("a fill dragged past the bottom edge follows the last row above pinned rows", async () => {
  const transactions: EditTransaction[] = []
  const many: Task[] = Array.from({ length: 80 }, (_, i) => ({
    id: `m${i}`,
    name: `Task ${i}`,
    hours: 0,
    due: new Date(2026, 0, 1),
  }))
  await render(
    <Tasks
      transactions={transactions}
      data={many}
      initialState={{ rowPinning: { top: [], bottom: ["m79"] } }}
    />
  )
  const scroller = page.getByRole("grid", { name: "Tasks" }).element()
  const box = scroller.getBoundingClientRect()
  await cell(1, 1).click()
  await expect.poll(handleCell).toBe(cell(1, 1).element())

  const body = page.elementLocator(document.body)
  const past = { x: box.left + 100, y: box.bottom + 30 }
  await userEvent.pointer([{ target: fillHandle(), keys: "[MouseLeft>]" }])
  await userEvent.pointer([{ target: body, coords: past }])
  await expect
    .poll(() => scroller.scrollTop, { timeout: 10_000 })
    .toBeGreaterThan(100)
  const preview = () =>
    [...document.querySelectorAll('[data-slot="data-grid-fill-preview"]')].map(
      (node) => node.closest("[data-row-id]")?.getAttribute("data-row-id")
    )
  await expect.poll(() => preview().length).toBeGreaterThan(0)
  expect(preview()).not.toContain("m79")
  await userEvent.pointer([
    { target: body, coords: past, keys: "[/MouseLeft]" },
  ])
})
