import {
  applyEditTransactionToRows,
  DataGrid,
  type CellChange,
  type DataGridColumnDef,
  type DataGridInstance,
  type EditMode,
  type EditTransaction,
  type RowValidator,
} from "@prt-ts/advance-data-grid"
import { useRef, useState } from "react"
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

// saves the row from any of its cells
const saveKeys = "{Control>}{Enter}{/Control}"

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
  await enter("7", saveKeys)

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
  await enter(" ", saveKeys)
  await expect.element(cell(1, 1)).toHaveAttribute("aria-invalid", "true")
  expect(editors().elements()).toHaveLength(3)
  expect(transactions).toEqual([])

  await enter("Desk", "{Tab}")
  await enter("0", saveKeys)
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
  await userEvent.keyboard(saveKeys)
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

test("a star rating in the editing row shows the clicked value", async () => {
  await render(
    <DataGrid
      aria-label="Tasks"
      data={[{ id: "t1", rating: 1 }]}
      columns={[
        {
          accessorKey: "rating",
          header: "Rating",
          cellEditor: "rating",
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
  const stars = () =>
    document.querySelectorAll<HTMLElement>("[data-slot=data-grid-rating-star]")
  await userEvent.click(stars()[3]!)
  await expect
    .element(page.getByRole("slider"))
    .toHaveAttribute("aria-valuenow", "4")
})

interface Order {
  id: string
  customer: string
  size: string
  notes: string
}

const orders: Order[] = Array.from({ length: 200 }, (_, index) => ({
  id: `o${index + 1}`,
  customer: `Customer ${index + 1}`,
  size: "S",
  notes: "",
}))

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "customer", header: "Customer", editable: true },
  {
    accessorKey: "size",
    header: "Size",
    editable: true,
    cellEditor: "select",
    editorOptions: ["S", "M"],
  },
  {
    accessorKey: "notes",
    header: "Notes",
    editable: true,
    cellEditor: "longText",
  },
]

async function renderOrders(detail = false, editMode: EditMode = "row") {
  await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      editOwnership="uncontrolled"
      editMode={editMode}
      style={{ height: 300 }}
      {...(detail && {
        renderDetailRow: () => <div style={{ height: 150 }}>Lines</div>,
        initialState: { expanded: { o20: true } },
      })}
    />
  )
  const scroller = document.querySelector<HTMLElement>("[data-slot=data-grid]")!
  const at = (id: string, column: string) =>
    document.querySelector<HTMLElement>(
      `[data-row-id="${id}"][data-column-id="${column}"]`
    )
  const scrollTo = async (top: number) => {
    scroller.scrollTop = top
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return { scroller, at, scrollTo }
}

test("a press on a popup editor's cell in the editing row opens it, and a second press keeps typing", async () => {
  const { at } = await renderOrders()
  await userEvent.dblClick(at("o1", "customer")!)
  await userEvent.click(at("o1", "size")!)
  await userEvent.click(page.getByRole("option", { name: "M" }))
  await userEvent.click(at("o1", "notes")!)
  await expect.element(page.getByRole("dialog")).toBeVisible()
  await userEvent.click(at("o1", "notes")!)
  await userEvent.keyboard("Call first{Enter}")
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument()
  expect(at("o1", "size")!.textContent).toBe("M")
  expect(at("o1", "notes")!.textContent).toBe("Call first")
})

test("a popup editor in the editing row keeps the typed text when the user comes back to it", async () => {
  const { at } = await renderOrders()
  const notes = () => page.getByRole("dialog").getByRole("textbox")
  await userEvent.click(at("o1", "notes")!)
  await userEvent.keyboard("Call")
  await expect.element(notes()).toHaveValue("Call")

  await userEvent.click(at("o1", "customer")!)
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument()
  await userEvent.click(at("o1", "notes")!)
  await expect.element(notes()).toHaveValue("Call")
  await userEvent.keyboard(" first{Enter}")
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument()
  expect(at("o1", "notes")!.textContent).toBe("Call first")
})

test.each([false, true])(
  "the editing row stays in view while the Grid scrolls (open Detail Row: %s)",
  async (detail) => {
    const { scroller, at, scrollTo } = await renderOrders(detail)
    await scrollTo(600)
    await userEvent.dblClick(at("o20", "customer")!)
    const input = document.activeElement as HTMLInputElement
    await userEvent.fill(input, "Edited")
    const box = () => at("o20", "customer")!.getBoundingClientRect()
    const height = box().height
    const view = scroller.getBoundingClientRect()
    const header = document
      .querySelector("[role=columnheader]")!
      .getBoundingClientRect()

    await scrollTo(4000)
    expect(Math.abs(box().top - header.bottom)).toBeLessThan(3)
    expect(document.activeElement).toBe(input)

    await scrollTo(0)
    expect(Math.abs(box().bottom - view.bottom)).toBeLessThan(4)
    expect(box().height).toBeCloseTo(height, 0)

    await scrollTo(4000)
    await userEvent.keyboard("{Tab}")
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(scroller.scrollTop).toBe(4000)

    // the first Escape closes the popup Tab opened
    await userEvent.keyboard("{Escape}{Escape}")
    await expect.poll(() => at("o20", "customer")).toBeNull()
    expect(scroller.scrollTop).toBe(4000)
  }
)

test("a press on a row in view doesn't scroll to its open Detail Row", async () => {
  const { scroller, at, scrollTo } = await renderOrders(true)
  await scrollTo(520)
  const top = scroller.scrollTop
  const row = at("o20", "customer")!.getBoundingClientRect()
  const view = scroller.getBoundingClientRect()
  // the row is in view, its Detail Row only in part
  expect(row.bottom).toBeLessThan(view.bottom)
  expect(row.bottom + 150).toBeGreaterThan(view.bottom)
  await userEvent.click(at("o20", "customer")!)
  expect(scroller.scrollTop).toBe(top)
})

test.each(["customer", "notes"])(
  "the cell being edited stays in view while the Grid scrolls (%s)",
  async (column) => {
    const { scroller, at, scrollTo } = await renderOrders(false, "cell")
    await scrollTo(600)
    await userEvent.dblClick(at("o20", column)!)
    const input = document.activeElement as HTMLInputElement
    await userEvent.fill(input, "Edited")
    const box = () => at("o20", column)!.getBoundingClientRect()
    const view = scroller.getBoundingClientRect()
    const header = document
      .querySelector("[role=columnheader]")!
      .getBoundingClientRect()

    await scrollTo(4000)
    expect(Math.abs(box().top - header.bottom)).toBeLessThan(3)
    expect(document.activeElement).toBe(input)

    await scrollTo(0)
    expect(Math.abs(box().bottom - view.bottom)).toBeLessThan(4)

    await userEvent.keyboard("{Enter}")
    await expect.poll(() => at("o20", column)?.textContent).toBe("Edited")
  }
)

test.each(["cell", "row"] as const)(
  "scrolling sideways keeps the open Cell Editor and its text (%s mode)",
  async (editMode) => {
    const names = Array.from({ length: 30 }, (_, index) => `c${index}`)
    await render(
      <DataGrid
        aria-label="Wide"
        data={[Object.fromEntries(names.map((name) => [name, name]))]}
        columns={names.map((name) => ({
          accessorKey: name,
          header: name,
          size: 150,
          editable: true,
        }))}
        editOwnership="uncontrolled"
        editMode={editMode}
        style={{ height: 300, width: 500 }}
      />
    )
    await userEvent.dblClick(cell(1, 0))
    const input = document.activeElement as HTMLInputElement
    await userEvent.fill(input, "Edited")
    const scroller = document.querySelector("[data-slot=data-grid]")!
    scroller.scrollLeft = 3000
    await expect
      .poll(() => document.querySelector("[data-column-id=c22]"))
      .not.toBeNull()
    expect(document.activeElement).toBe(input)
    await userEvent.keyboard(editMode === "row" ? saveKeys : "{Enter}")
    scroller.scrollLeft = 0
    await expect.element(cell(1, 0)).toHaveTextContent("Edited")
  }
)

const undoKeys = "{Control>}z{/Control}"

test("undo reverts a saved row edit as one step", async () => {
  const transactions: EditTransaction[] = []
  await render(<Products onTransaction={(t) => transactions.push(t)} />)

  await cell(1, 1).dblClick()
  await enter("Lantern", "{Tab}")
  await enter("7", saveKeys)
  await expect.element(cell(1, 2)).toHaveFocus()

  await userEvent.keyboard(undoKeys)
  await expect.element(cell(1, 1)).toHaveTextContent("Lamp")
  await expect.element(cell(1, 2)).toHaveTextContent("3")
  expect(transactions).toHaveLength(2)
  expect(transactions[1]!.source).toBe("undo")
  expect(transactions[1]!.changes).toHaveLength(2)

  await userEvent.keyboard("{Control>}y{/Control}")
  await expect.element(cell(1, 1)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 2)).toHaveTextContent("7")
})

test("in batch Commit Mode undo reverts a saved row edit as one step", async () => {
  await render(<Products commitMode="batch" onTransaction={() => {}} />)

  await cell(1, 1).dblClick()
  await enter("Lantern", "{Tab}")
  await enter("7", saveKeys)
  await expect.element(cell(1, 2)).toHaveFocus()

  await userEvent.keyboard(undoKeys)
  await expect.element(cell(1, 1)).toHaveTextContent("Lamp")
  await expect.element(cell(1, 2)).toHaveTextContent("3")
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-dirty")
})

test("a cancelled row edit leaves nothing to undo", async () => {
  const transactions: EditTransaction[] = []
  await render(<Products onTransaction={(t) => transactions.push(t)} />)

  await cell(2, 1).dblClick()
  await enter("Bench", saveKeys)
  await expect.element(cell(2, 1)).toHaveTextContent("Bench")

  await cell(1, 1).dblClick()
  await enter("Lantern", "{Tab}")
  await enter("7", "{Escape}")
  await expect.element(cell(1, 2)).toHaveFocus()

  // undo reaches the edit before the cancelled one
  await userEvent.keyboard(undoKeys)
  await expect.element(cell(2, 1)).toHaveTextContent("Chair")
  await expect.element(cell(1, 1)).toHaveTextContent("Lamp")
  expect(transactions).toHaveLength(2)
})

const press = (keys: string) => userEvent.keyboard(keys)
const editor = (name: string) => page.getByRole("textbox", { name })

test("Enter goes through the row's cells, then saves and edits the next row; after the last row it stops", async () => {
  const transactions: EditTransaction[] = []
  await render(<Products onTransaction={(t) => transactions.push(t)} />)
  await cell(1, 1).dblClick()
  await enter("Lantern", "{Enter}")
  await expect.element(editor("Edit Stock")).toHaveFocus()
  await press("{Shift>}{Enter}{/Shift}")
  await expect.element(editor("Edit Name")).toHaveFocus()
  await press("{Enter}{Enter}")
  await expect.element(editor("Edit Reserved")).toHaveFocus()
  expect(transactions).toEqual([])

  await press("{Enter}")
  await expect.element(editor("Edit Name")).toHaveValue("Chair")
  await expect.element(editor("Edit Name")).toHaveFocus()
  expect(editors().elements()).toHaveLength(3)
  expect(transactions).toHaveLength(1)

  await press("{Enter}{Enter}{Enter}")
  await expect.poll(() => editors().elements().length).toBe(0)
  await expect.element(cell(2, 3)).toHaveFocus()
  expect(transactions).toHaveLength(1)
})

test("Enter on the last cell of an invalid row goes to the cell to fix", async () => {
  await render(<Products onTransaction={() => {}} />)
  await cell(1, 1).dblClick()
  await enter(" ", "{Enter}{Enter}{Enter}")
  await expect.element(editor("Edit Name")).toHaveFocus()
  await expect.element(cell(1, 1)).toHaveAttribute("aria-invalid", "true")
  expect(editors().elements()).toHaveLength(3)
})

test("a press outside saves the row; one inside, or on an element that keeps the row open, doesn't", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <>
      <Products onTransaction={(t) => transactions.push(t)} />
      <button type="button" data-keep-row-editing>
        Help
      </button>
      <p>Outside</p>
    </>
  )
  await cell(1, 1).dblClick()
  await userEvent.fill(document.activeElement!, "Lantern")
  // a read-only cell of the same row
  await cell(1, 0).click()
  await page.getByRole("button", { name: "Help" }).click()
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(editors().elements()).toHaveLength(3)

  await editor("Edit Stock").click()
  await userEvent.fill(document.activeElement!, "8")
  await page.getByText("Outside").click()
  await expect.poll(() => editors().elements().length).toBe(0)
  expect(
    transactions.map(({ changes }) => changes.map((c) => c.newValue))
  ).toEqual([["Lantern", 8]])

  // Cancel still cancels
  await cell(2, 1).dblClick()
  await userEvent.fill(document.activeElement!, "Stool")
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect.element(cell(2, 1)).toHaveTextContent("Chair")

  // another row
  await cell(2, 1).dblClick()
  await userEvent.fill(document.activeElement!, "Stool")
  await cell(1, 0).click()
  await expect.element(cell(2, 1)).toHaveTextContent("Stool")
  await expect.poll(() => editors().elements().length).toBe(0)
})

test("in a row, a popup closes back to its cell, where Enter goes on and Escape cancels the row", async () => {
  const { at } = await renderOrders()
  const dialog = page.getByRole("dialog")
  await userEvent.dblClick(at("o1", "customer")!)
  await press("{Enter}")
  await expect.element(dialog.getByRole("listbox")).toHaveFocus()
  await press("{Tab}")
  await expect.element(dialog.getByRole("listbox")).toHaveFocus()
  await press("{End}{ArrowUp}{Enter}")
  await expect.element(dialog).not.toBeInTheDocument()
  await expect
    .poll(() => at("o1", "size")!.contains(document.activeElement))
    .toBe(true)
  const size = at("o1", "size")!.textContent

  // reopens, and Escape drops only this cell's change
  await press("{F2}")
  await expect.element(dialog.getByRole("listbox")).toHaveFocus()
  await press("{Home}{Escape}")
  await expect.element(dialog).not.toBeInTheDocument()
  expect(at("o1", "size")!.textContent).toBe(size)

  await press("{Enter}")
  await expect.element(dialog.getByRole("textbox")).toHaveFocus()
  await press("{Escape}{Escape}")
  await expect.poll(() => at("o1", "size")!.textContent).not.toBe(size)
  expect(document.querySelector("[data-editing]")).toBeNull()
})

test("your own buttons can save through gridRef, without the Grid's", async () => {
  const transactions: EditTransaction[] = []
  const saves: CellChange[][] = []
  function Outside() {
    const grid = useRef<DataGridInstance<Product, unknown>>(null)
    return (
      <>
        <button type="button" onClick={() => grid.current?.saveDraft()}>
          Save all
        </button>
        <DataGrid
          gridRef={grid}
          aria-label="Products"
          data={products}
          columns={columns}
          getRowId={(product) => product.id}
          editOwnership="uncontrolled"
          editMode="row"
          commitMode="batch"
          editActions={false}
          onEditTransaction={(t) => transactions.push(t)}
          onSaveDraft={(changes) => saves.push(changes)}
        />
      </>
    )
  }
  await render(<Outside />)
  await cell(1, 1).dblClick()
  await userEvent.fill(document.activeElement!, "Lantern")
  const ownButtons = page.getByRole("button", {
    name: /^(Save|Cancel|Discard)/,
  })
  expect(ownButtons.elements().map((b) => b.textContent)).toEqual(["Save all"])
  await page.getByRole("button", { name: "Save all" }).click()
  await expect.poll(() => saves.length).toBe(1)
  expect(saves[0]![0]).toMatchObject({ rowId: "p1", newValue: "Lantern" })
  await expect.poll(() => editors().elements().length).toBe(0)
})

test("only the cell the user is in has the strong border; the row's other editors are lighter", async () => {
  await render(<Products onTransaction={() => {}} />)
  const widths = () =>
    [...document.querySelectorAll("[data-editing]")].map(
      (node) => getComputedStyle(node).outlineWidth
    )
  await cell(1, 1).dblClick()
  await expect.poll(widths).toEqual(["2px", "1px", "1px"])
  await press("{Enter}")
  await expect.poll(widths).toEqual(["1px", "2px", "1px"])
  await cell(1, 3).click()
  await expect.poll(widths).toEqual(["1px", "1px", "2px"])
})
