import { expect, test } from "vitest"

import type { EditTransaction } from "@/headless/cell-editing-feature"
import type { DataGridOptions } from "@/headless/features"
import { createGrid } from "./create-grid"

interface Product {
  id: string
  name: string
  stock: number
}

function setup(options: Partial<DataGridOptions<Product>> = {}) {
  const sent: EditTransaction[] = []
  const grid = createGrid<Product>({
    data: [
      { id: "p1", name: "Lamp", stock: 3 },
      { id: "p2", name: "Chair", stock: 12 },
    ],
    columns: [
      {
        accessorKey: "name",
        editable: true,
        validate: (value) => (value ? null : "Name is required"),
      },
      { accessorKey: "stock", dataType: "number", editable: true },
    ],
    getRowId: (row) => row.id,
    onEditTransaction: (transaction) => sent.push(transaction),
    ...options,
  })
  const edit = (
    rowId: string,
    columnId: string,
    oldValue: unknown,
    newValue: unknown
  ) =>
    grid.applyEditTransaction({
      source: "edit",
      changes: [{ rowId, columnId, oldValue, newValue }],
    })
  const history = () => grid.atoms.editHistory.get()
  const draft = () =>
    grid
      .getDraftChanges()
      .map((c) => [c.rowId, c.columnId, c.oldValue, c.newValue])
  return { grid, sent, edit, history, draft }
}

const modes = ["immediate", "batch"] as const

test.each(modes)(
  "%s: a saved row edit is one undo step with every changed cell",
  (commitMode) => {
    const { grid, sent, edit, history } = setup({ commitMode })
    grid.startRowEditing("p1")
    edit("p1", "name", "Lamp", "Lantern")
    edit("p1", "stock", 3, 5)
    edit("p1", "stock", 5, 7)
    expect(history().undo).toEqual([])
    expect(grid.saveRowEdit()).toBe(true)

    const saved = {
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
    }
    expect(history().undo).toEqual([saved])
    expect(sent).toEqual(commitMode === "immediate" ? [saved] : [])
  }
)

test.each(modes)("%s: a cancelled row edit leaves no trace", (commitMode) => {
  const { grid, sent, edit, draft } = setup({ commitMode })
  grid.startRowEditing("p1")
  edit("p1", "name", "Lamp", "")
  grid.cancelRowEdit()

  expect(draft()).toEqual([])
  expect(grid.getValidationIssues()).toEqual([])
  expect(grid.getCanUndo()).toBe(false)
  expect(grid.getEditingRowId()).toBeUndefined()
  expect(sent).toEqual([])
})

test("a row edit that changes nothing in the end adds no undo step", () => {
  const { grid, edit } = setup()
  grid.startRowEditing("p1")
  edit("p1", "stock", 3, 5)
  edit("p1", "stock", 5, 3)
  expect(grid.saveRowEdit()).toBe(true)
  expect(grid.getCanUndo()).toBe(false)
})

test("a paste across the editing row records the other rows at once and the row when saved", () => {
  const { grid, history } = setup({ commitMode: "batch" })
  grid.startRowEditing("p1")
  grid.applyEditTransaction({
    source: "paste",
    changes: [
      { rowId: "p1", columnId: "stock", oldValue: 3, newValue: 1 },
      { rowId: "p2", columnId: "stock", oldValue: 12, newValue: 2 },
    ],
  })
  const rows = () => history().undo.map((t) => t.changes.map((c) => c.rowId))
  expect(rows()).toEqual([["p2"]])
  grid.saveRowEdit()
  expect(rows()).toEqual([["p2"], ["p1"]])
})

test("undo waits while its row is being edited", () => {
  const { grid, edit } = setup({ commitMode: "batch" })
  edit("p1", "stock", 3, 5)
  grid.startRowEditing("p1")
  expect(grid.getCanUndo()).toBe(false)
  expect(grid.undo()).toBeUndefined()
  grid.cancelRowEdit()
  expect(grid.getCanUndo()).toBe(true)
  expect(grid.undo()?.changes[0]).toMatchObject({ newValue: 3 })
})

test("an invalid cell blocks saving the row", () => {
  const { grid, edit, sent } = setup()
  grid.startRowEditing("p1")
  edit("p1", "name", "Lamp", "")
  expect(grid.saveRowEdit()).toBe(false)
  expect(grid.getEditingRowId()).toBe("p1")
  edit("p1", "name", "", "Desk")
  expect(grid.saveRowEdit()).toBe(true)
  expect(sent).toHaveLength(1)
})

test("saving or discarding the Draft starts a new undo history", () => {
  const { grid, edit, draft, sent } = setup({ commitMode: "batch" })
  edit("p1", "stock", 3, 5)
  expect(grid.saveDraft()).toEqual([])
  expect(sent).toHaveLength(1)
  expect(grid.getCanUndo()).toBe(false)

  edit("p2", "stock", 12, 1)
  grid.discardDraft()
  expect(draft()).toEqual([])
  expect(grid.getCanUndo()).toBe(false)
})
