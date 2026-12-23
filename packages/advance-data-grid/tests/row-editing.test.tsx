import {
  applyEditTransactionToRows,
  DataGrid,
  type CellChange,
  type DataGridColumnDef,
  type EditTransaction,
  type RowValidator,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Product {
  id: string
  name: string
  stock: number
  reserved: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", stock: 3, reserved: 1 },
  { id: "p2", name: "Chair", stock: 12, reserved: 0 },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "id", header: "Id" },
  {
    accessorKey: "name",
    header: "Name",
    editable: true,
    validate: (value) => (String(value).trim() ? null : "Name is required"),
  },
  { accessorKey: "stock", header: "Stock", dataType: "number", editable: true },
  {
    accessorKey: "reserved",
    header: "Reserved",
    dataType: "number",
    editable: true,
  },
]

const reservedWithinStock: RowValidator<Product> = (row) =>
  row.reserved > row.stock ? "Reserved can't exceed stock" : null

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

const editors = () => page.getByRole("grid").getByRole("textbox")

// replaces the focused editor's text, then presses `key`
async function enter(text: string, key: string) {
  const input = document.activeElement as HTMLInputElement
  await userEvent.fill(input, text)
  await userEvent.keyboard(key)
}

function Products({
  commitMode,
  validateRow,
  onTransaction,
  onSaveDraft,
}: {
  commitMode?: "batch"
  validateRow?: RowValidator<Product>
  onTransaction: (transaction: EditTransaction) => void
  onSaveDraft?: (changes: CellChange[]) => void
}) {
  const [rows, setRows] = useState(products)
  return (
    <DataGrid
      aria-label="Products"
      data={rows}
      columns={columns}
      getRowId={(product) => product.id}
      editMode="row"
      commitMode={commitMode}
      validateRow={validateRow}
      onSaveDraft={onSaveDraft}
      onEditTransaction={(transaction) => {
        onTransaction(transaction)
        setRows((current) =>
          applyEditTransactionToRows(current, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 600 }}
    />
  )
}

test("editing a row opens every editable cell and saves them as one Edit Transaction", async () => {
  const transactions: EditTransaction[] = []
  await render(<Products onTransaction={(t) => transactions.push(t)} />)

  await cell(1, 1).dblClick()
  await expect.poll(() => editors().elements().length).toBe(3)
  await expect
    .element(page.getByRole("textbox", { name: "Edit Name" }))
    .toHaveFocus()
  await expect.element(cell(1, 0)).toHaveTextContent("p1")

  await enter("Lantern", "{Tab}")
  await expect
    .element(page.getByRole("textbox", { name: "Edit Stock" }))
    .toHaveFocus()
  await enter("7", "{Enter}")

  await expect.poll(() => editors().elements().length).toBe(0)
  await expect.element(cell(1, 1)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 2)).toHaveTextContent("7")
  await expect.element(cell(1, 2)).toHaveFocus()
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        {
          rowId: "p1",
          columnId: "name",
          oldValue: "Lamp",
          newValue: "Lantern",
        },
        { rowId: "p1", columnId: "stock", oldValue: 3, newValue: 7 },
      ],
    },
  ])
})

test("Escape restores the whole row", async () => {
  const transactions: EditTransaction[] = []
  await render(<Products onTransaction={(t) => transactions.push(t)} />)

  await cell(2, 1).dblClick()
  await enter("Stool", "{Tab}")
  await enter("99", "{Escape}")

  await expect.poll(() => editors().elements().length).toBe(0)
  await expect.element(cell(2, 1)).toHaveTextContent("Chair")
  await expect.element(cell(2, 2)).toHaveTextContent("12")
  await expect.element(cell(2, 1)).not.toHaveAttribute("data-dirty")
  expect(transactions).toEqual([])
})

test("an invalid cell or a failing row rule blocks saving the row", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <Products
      validateRow={reservedWithinStock}
      onTransaction={(t) => transactions.push(t)}
    />
  )

  await cell(1, 1).dblClick()
  await enter(" ", "{Enter}")
  await expect.element(cell(1, 1)).toHaveAttribute("aria-invalid", "true")
  expect(editors().elements()).toHaveLength(3)
  expect(transactions).toEqual([])

  await enter("Desk", "{Tab}")
  await enter("0", "{Enter}")
  await expect
    .element(page.getByText("Reserved can't exceed stock"))
    .toBeVisible()
  expect(editors().elements()).toHaveLength(3)
  expect(transactions).toEqual([])

  await page.getByRole("textbox", { name: "Edit Reserved" }).click()
  await userEvent.fill(
    page.getByRole("textbox", { name: "Edit Reserved" }),
    "0"
  )
  await page.getByRole("button", { name: "Save row" }).click()

  await expect.poll(() => editors().elements().length).toBe(0)
  await expect
    .element(page.getByText("Reserved can't exceed stock"))
    .not.toBeInTheDocument()
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        { rowId: "p1", columnId: "name", oldValue: "Lamp", newValue: "Desk" },
        { rowId: "p1", columnId: "stock", oldValue: 3, newValue: 0 },
        { rowId: "p1", columnId: "reserved", oldValue: 1, newValue: 0 },
      ],
    },
  ])
})

test("in batch Commit Mode a saved row waits in the Draft as one Edit Transaction", async () => {
  const transactions: EditTransaction[] = []
  const saves: CellChange[][] = []
  await render(
    <Products
      commitMode="batch"
      onTransaction={(t) => transactions.push(t)}
      onSaveDraft={(changes) => saves.push(changes)}
    />
  )

  await cell(2, 2).dblClick()
  await enter("5", "{Tab}")
  await enter("2", "{Enter}")
  await expect.poll(() => editors().elements().length).toBe(0)
  await expect.element(cell(2, 2)).toHaveAttribute("data-dirty")
  expect(transactions).toEqual([])

  await page.getByRole("button", { name: "Save", exact: true }).click()
  await expect.element(cell(2, 2)).not.toHaveAttribute("data-dirty")
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        { rowId: "p2", columnId: "stock", oldValue: 12, newValue: 5 },
        { rowId: "p2", columnId: "reserved", oldValue: 0, newValue: 2 },
      ],
    },
  ])
  expect(saves).toHaveLength(1)
})

interface Task {
  id: string
  name: string
  status: string
  note: string
  due: Date
  tags: string[]
  done: boolean
}

test("a row of popup, choice, simple and toggle editors opens without a render loop", async () => {
  const errors: unknown[] = []
  const onError = (event: ErrorEvent) => errors.push(event.error)
  window.addEventListener("error", onError)
  const transactions: EditTransaction[] = []
  const taskColumns: DataGridColumnDef<Task>[] = [
    { accessorKey: "name", header: "Name", editable: true },
    {
      accessorKey: "status",
      header: "Status",
      dataType: "select",
      editable: true,
      editorOptions: ["open", "done"],
    },
    {
      accessorKey: "note",
      header: "Note",
      cellEditor: "longText",
      editable: true,
    },
    { accessorKey: "due", header: "Due", dataType: "date", editable: true },
    {
      accessorKey: "tags",
      header: "Tags",
      cellEditor: "tags",
      editable: true,
      cell: ({ getValue }) => (getValue() as string[]).join(", "),
    },
    {
      accessorKey: "done",
      header: "Done",
      dataType: "boolean",
      editable: true,
    },
  ]
  await render(
    <DataGrid
      aria-label="Tasks"
      data={[
        {
          id: "t1",
          name: "Ship",
          status: "open",
          note: "soon",
          due: new Date(2026, 0, 5),
          tags: ["a"],
          done: false,
        },
      ]}
      columns={taskColumns}
      getRowId={(task) => task.id}
      editMode="row"
      onEditTransaction={(transaction) => transactions.push(transaction)}
      style={{ height: 300, width: 900 }}
    />
  )

  await cell(1, 0).dblClick()
  const name = page.getByRole("textbox", { name: "Edit Name" })
  await expect.element(name).toHaveFocus()
  // only the active cell's popup opens
  await expect
    .poll(
      () =>
        document.querySelectorAll('[data-slot="data-grid-cell-editor-popup"]')
          .length
    )
    .toBe(0)
  await new Promise((resolve) => setTimeout(resolve, 200))
  await expect.element(name).toHaveFocus()

  await enter("Shipped", "{Tab}")
  await expect
    .poll(
      () =>
        document.querySelectorAll('[data-slot="data-grid-cell-editor-popup"]')
          .length
    )
    .toBe(1)
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => transactions.length).toBe(1)
  expect(transactions[0]?.changes[0]).toMatchObject({
    columnId: "name",
    newValue: "Shipped",
  })
  window.removeEventListener("error", onError)
  expect(errors).toEqual([])
})

test("Tab in Row Editing Mode scrolls a column that was out of view in and edits it", async () => {
  type Wide = Record<string, string>
  const keys = Array.from({ length: 12 }, (_, i) => `c${i + 1}`)
  const row: Wide = Object.fromEntries(keys.map((key) => [key, key]))
  await render(
    <DataGrid
      aria-label="Wide"
      data={[{ id: "w1", ...row }]}
      columns={keys.map((key) => ({
        accessorKey: key,
        header: key.toUpperCase(),
        size: 150,
        editable: true,
      }))}
      getRowId={(wide) => wide.id!}
      editMode="row"
      editOwnership="uncontrolled"
      style={{ height: 200, width: 400 }}
    />
  )
  await cell(1, 0).dblClick()
  await expect
    .element(page.getByRole("textbox", { name: "Edit C1" }))
    .toHaveFocus()
  for (let i = 0; i < 9; i++) await userEvent.keyboard("{Tab}")
  const c10 = page.getByRole("textbox", { name: "Edit C10" })
  await expect.element(c10).toHaveFocus()
  const grid = page.getByRole("grid", { name: "Wide" }).element()
  const box = c10.element().getBoundingClientRect()
  expect(box.right).toBeLessThanOrEqual(grid.getBoundingClientRect().right + 1)
})

test("a checkbox in the editing row shows each click, and Escape restores it", async () => {
  await render(
    <DataGrid
      aria-label="Tasks"
      data={[{ id: "t1", title: "Pack", done: false }]}
      columns={[
        { accessorKey: "title", header: "Title", editable: true },
        {
          accessorKey: "done",
          header: "Done",
          dataType: "boolean",
          editable: true,
        },
      ]}
      getRowId={(task) => task.id}
      editOwnership="uncontrolled"
      editMode="row"
      style={{ height: 300 }}
    />
  )
  await userEvent.dblClick(cell(1, 0))
  const done = page.getByRole("grid").getByRole("checkbox")
  await done.click()
  await expect.element(done).toBeChecked()
  await done.click()
  await expect.element(done).not.toBeChecked()
  await done.click()
  await expect.element(done).toBeChecked()
  await userEvent.keyboard("{Escape}")
  await expect.element(done).not.toBeChecked()
})
