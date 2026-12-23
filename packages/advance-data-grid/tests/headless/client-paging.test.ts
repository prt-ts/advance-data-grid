import { expect, test } from "vitest"

import type { DataGridOptions } from "@/headless/features"
import { exportToCsv } from "@/headless/csv-export"
import { getGridRowModel } from "@/headless/grid-row-model"
import { applyEditTransactionToRows } from "@/headless/index"
import { createInMemoryDataSource } from "@/headless/in-memory-data-source"
import { createGrid } from "./create-grid"

interface Item {
  id: string
  name: string
  kind: string
  price: number
}

const makeItems = (count: number): Item[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `r${i + 1}`,
    name: `Item ${i + 1}`,
    kind: i % 2 ? "odd" : "even",
    price: i + 1,
  }))

function setup(options: Partial<DataGridOptions<Item>> = {}) {
  const base: DataGridOptions<Item> = {
    data: makeItems(25),
    columns: [
      { accessorKey: "name", editable: true },
      { accessorKey: "kind" },
      { accessorKey: "price", dataType: "number" },
    ],
    getRowId: (row) => row.id,
    enablePagination: true,
    paginateExpandedRows: false,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
    ...options,
  } as DataGridOptions<Item>
  const grid = createGrid<Item>(base)
  const setData = (data: Item[]) =>
    grid.setOptions((old) => ({ ...old, data }) as typeof old)
  return { grid, setData }
}

type Grid = ReturnType<typeof setup>["grid"]
const shown = (grid: Grid) => grid.getRowModel().rows.map((row) => row.id)
const ids = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `r${from + i}`)

test("shows one page of rows and reports where it is", () => {
  const { grid } = setup()
  expect(shown(grid)).toEqual(ids(1, 10))
  expect(grid.getPageCount()).toBe(3)
  grid.setPageIndex(2)
  expect(shown(grid)).toEqual(ids(21, 25))
  expect(getGridRowModel(grid).getPage()).toEqual({
    pageIndex: 2,
    offset: 20,
    rowCount: 5,
    total: 25,
  })
})

test("without enablePagination, or with a Data Source, there are no client pages", () => {
  const { grid } = setup({ enablePagination: undefined })
  expect(shown(grid)).toHaveLength(25)
  expect(getGridRowModel(grid).getPage()).toBeUndefined()
  const server = setup({
    data: undefined,
    dataSource: createInMemoryDataSource(makeItems(5)),
  } as Partial<DataGridOptions<Item>>).grid
  expect(server.getIsClientPaging()).toBe(false)
})

test("the last page is shown when there are fewer pages than before", () => {
  const { grid, setData } = setup()
  grid.setPageIndex(2)
  setData(makeItems(12))
  expect(grid.getClientPageIndex()).toBe(1)
  expect(shown(grid)).toEqual(["r11", "r12"])
  setData([])
  expect(grid.getClientPageIndex()).toBe(0)
  expect(shown(grid)).toEqual([])
})

test("new data keeps the page; a new sort or filter goes to the first", async () => {
  const { grid, setData } = setup()
  shown(grid)
  grid.setPageIndex(1)
  setData(makeItems(25))
  shown(grid)
  await Promise.resolve()
  expect(grid.getClientPageIndex()).toBe(1)

  grid.setSorting([{ id: "price", desc: true }])
  shown(grid)
  await Promise.resolve()
  expect(grid.getClientPageIndex()).toBe(0)
  expect(shown(grid)[0]).toBe("r25")

  grid.setPageIndex(1)
  grid.setColumnFilters([{ id: "kind", value: "odd" }])
  shown(grid)
  await Promise.resolve()
  expect(grid.getClientPageIndex()).toBe(0)
})

test("selection covers every page and stays when the page changes", () => {
  const { grid } = setup({ enableRowSelection: true })
  grid.getColumn("price")!.select()
  expect(grid.getCellRangeSummary()).toMatchObject({ count: 25, sum: 325 })
  grid.getRow("r2").toggleSelected(true)
  grid.setPageIndex(1)
  grid.getRow("r12").toggleSelected(true)
  expect(grid.getColumn("price")!.getIsSelected()).toBe(true)
  expect(grid.getSelectedRowIds()).toEqual(["r2", "r12"])
})

test("a Cell Range runs over the edge of a page", () => {
  const { grid } = setup()
  grid.setFocusedCell("r10", "price")
  grid.extendCellRange("down")
  grid.extendCellRange("down")
  expect(grid.getCellRangeSummary()).toMatchObject({ count: 3, sum: 33 })
  // the arrow keys alone stay on the page
  grid.setFocusedCell("r10", "price")
  grid.moveFocus("down")
  expect(grid.getFocusedCell()?.row.id).toBe("r10")
})

test("pinned rows are on every page and in ranges once", () => {
  const { grid } = setup({
    initialState: {
      pagination: { pageIndex: 1, pageSize: 10 },
      rowPinning: { top: ["r3"], bottom: ["r15"] },
    },
  })
  expect(grid.getTopRows().map((row) => row.id)).toEqual(["r3"])
  expect(grid.getBottomRows().map((row) => row.id)).toEqual(["r15"])
  const order = grid.getRowsInDisplayOrder().map((row) => row.id)
  expect(order).toHaveLength(25)
  expect(new Set(order).size).toBe(25)
  expect([order[0], order.at(-1)]).toEqual(["r3", "r15"])
  grid.getColumn("price")!.select()
  expect(grid.getCellRangeSummary()).toMatchObject({ count: 25, sum: 325 })
})

test("find looks on every page and goes to the match", () => {
  const { grid } = setup()
  grid.openFind()
  grid.setFindQuery("Item 23")
  expect(grid.getFindMatches()).toHaveLength(1)
  grid.findNext()
  expect(grid.getClientPageIndex()).toBe(2)
  expect(grid.getFocusedCell()?.row.id).toBe("r23")
})

test("undo goes to the page of the cell it changed", () => {
  const { grid, setData } = setup()
  grid.setOptions(
    (old) =>
      ({
        ...old,
        onEditTransaction: (transaction) =>
          setData(
            applyEditTransactionToRows(
              grid.options.data as Item[],
              transaction,
              (row) => row.id
            )
          ),
      }) as typeof old
  )
  grid.setPageIndex(1)
  grid.applyEditTransaction({
    source: "edit",
    changes: [
      { rowId: "r12", columnId: "name", oldValue: "Item 12", newValue: "New" },
    ],
  })
  expect(grid.getRow("r12").original.name).toBe("New")
  grid.setPageIndex(0)
  grid.undo()
  expect(grid.getRow("r12").original.name).toBe("Item 12")
  expect(grid.getClientPageIndex()).toBe(1)
})

test("an export has the rows of every page", () => {
  const { grid } = setup()
  grid.setPageIndex(1)
  expect(exportToCsv(grid).trim().split(/\r?\n/)).toHaveLength(26)
})

test("a page holds whole groups", () => {
  const { grid } = setup({
    initialState: {
      grouping: ["kind"],
      expanded: true,
      pagination: { pageIndex: 0, pageSize: 1 },
    },
  })
  expect(grid.getPageCount()).toBe(2)
  // the group row and its 13 rows
  expect(shown(grid)).toHaveLength(14)
  grid.showRowPage("r2")
  expect(grid.getClientPageIndex()).toBe(1)
  expect(shown(grid)).toHaveLength(13)
})

test("the row being edited comes along to other pages", () => {
  const { grid } = setup({ editMode: "row" })
  grid.setPageIndex(1)
  grid.startRowEditing("r12")
  expect(shown(grid)).toEqual(ids(11, 20))
  grid.setPageIndex(2)
  expect(shown(grid)).toEqual(["r12", ...ids(21, 25)])
  expect(grid.getRowModel()).toBe(grid.getRowModel())
  grid.setPageIndex(0)
  expect(shown(grid)).toEqual([...ids(1, 10), "r12"])
  grid.setFocusedCell("r12", "name")
  expect(grid.getClientPageIndex()).toBe(0)
  expect(getGridRowModel(grid).getPage()).toMatchObject({ rowCount: 10 })
  grid.cancelRowEdit()
  expect(shown(grid)).toEqual(ids(1, 10))
})
