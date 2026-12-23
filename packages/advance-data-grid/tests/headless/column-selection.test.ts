import { expect, test } from "vitest"

import { createGrid } from "./create-grid"

const setup = (options = {}) =>
  createGrid({
    data: [
      { id: "a", name: "Lamp", price: 3 },
      { id: "b", name: "Chair", price: 1 },
      { id: "c", name: "Desk", price: 2 },
    ],
    columns: [
      { accessorKey: "id" },
      { accessorKey: "name" },
      { accessorKey: "price", dataType: "number" },
      { id: "actions" },
    ],
    getRowId: (row) => row.id,
    ...options,
  })

test("a selected column covers every row and keeps the Focused Cell's row", () => {
  const grid = setup()
  grid.setFocusedCell("b", "id")
  grid.getColumn("price")!.select()
  expect(grid.getCellRangeSummary()).toMatchObject({ count: 3, sum: 6 })
  expect(grid.getFocusedCell()?.id).toBe(
    grid.getRow("b").getAllCellsByColumnId().price!.id
  )
  expect(grid.getColumn("price")!.getIsSelected()).toBe(true)
  expect(grid.getColumn("name")!.getIsSelected()).toBe(false)
})

test("sorting and pinning rows leave the whole column selected", () => {
  const grid = setup()
  grid.getColumn("price")!.select()
  grid.setSorting([{ id: "price", desc: false }])
  expect(grid.getColumn("price")!.getIsSelected()).toBe(true)
  grid.getRow("c").pin("top")
  expect(grid.getColumn("price")!.getIsSelected()).toBe(true)
})

test("moving the range to another row makes it an ordinary Cell Range", () => {
  const grid = setup()
  grid.getColumn("name")!.select()
  grid.extendCellRange("down")
  expect(grid.getSelectedCellCount()).toBe(2)
  grid.extendCellRange("up")
  expect(grid.getSelectedCellCount()).toBe(1)
})

test("selecting from a Cell Range takes all its columns", () => {
  const grid = setup()
  grid.setFocusedCell("b", "id")
  grid.extendCellRange("right")
  expect(grid.toggleCellRangeColumns()).toBe(true)
  expect(grid.getSelectedCellCount()).toBe(6)
  grid.toggleCellRangeColumns()
  expect(grid.getSelectedCellCount()).toBe(1)
  expect(grid.getFocusedCell()?.column.id).toBe("id")
})

test("columns without a value, and grids without Cell Ranges, select nothing", () => {
  expect(setup().getColumn("actions")!.getCanSelect()).toBe(false)
  for (const options of [
    { enableCellSelection: false },
    { enableCellRangeSelection: false },
  ]) {
    const column = setup(options).getColumn("name")!
    expect(column.getCanSelect()).toBe(false)
    expect(column.getColumnMenuItems().map((item) => item.id)).not.toContain(
      "selectColumn"
    )
  }
  const empty = setup({ data: [] })
  empty.getColumn("name")!.select()
  expect(empty.getHasCellRange()).toBe(false)
})

test("unselecting takes the column out and leaves the others", () => {
  const grid = setup()
  const column = (id: string) => grid.getColumn(id)!
  column("id").select()
  column("price").select("extend")
  column("name").unselect()
  expect(column("name").getIsSelected()).toBe(false)
  expect(column("id").getIsSelected()).toBe(true)
  expect(column("price").getIsSelected()).toBe(true)
  column("id").unselect()
  expect(column("price").getIsOnlySelected()).toBe(true)
  column("price").unselect()
  expect(grid.getHasCellRange()).toBe(false)
  expect(grid.getFocusedCell()?.column.id).toBe("price")
})

const grouped = () =>
  setup({
    columns: [
      { accessorKey: "id" },
      {
        id: "product",
        columns: [
          { accessorKey: "name" },
          { accessorKey: "price", dataType: "number" },
          { id: "actions" },
        ],
      },
      { id: "copy", accessorFn: (row: { id: string }) => row.id },
    ],
  })

test("a Column Group selects the columns it shows", () => {
  const grid = grouped()
  const group = grid.getColumn("product")!
  group.select()
  expect(group.getIsOnlySelected()).toBe(true)
  expect(grid.getSelectedCellCount()).toBe(6)
  grid.getColumn("price")!.toggleVisibility(false)
  group.select()
  expect(grid.getSelectedCellCount()).toBe(3)
  group.select("toggle")
  expect(grid.getHasCellRange()).toBe(false)
})

test("a Column Group split by pinning is selected whole, without the columns between", () => {
  const grid = grouped()
  grid.getColumn("price")!.pin("start")
  const group = grid.getColumn("product")!
  group.select()
  expect(group.getIsSelected()).toBe(true)
  expect(grid.getColumn("id")!.getIsSelected()).toBe(false)
  group.unselect()
  expect(grid.getHasCellRange()).toBe(false)
})

test("extending to a Column Group reaches its far side", () => {
  const grid = grouped()
  grid.getColumn("copy")!.select()
  grid.getColumn("product")!.select("extend")
  expect(grid.getColumn("product")!.getIsSelected()).toBe(true)
  expect(grid.getColumn("id")!.getIsSelected()).toBe(false)
  grid.getColumn("id")!.select()
  grid.getColumn("product")!.select("extend")
  expect(grid.getColumn("product")!.getIsSelected()).toBe(true)
})
