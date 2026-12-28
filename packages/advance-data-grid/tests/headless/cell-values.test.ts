import { expect, test } from "vitest"

import type { EditTransaction } from "@/headless/cell-editing-feature"
import { convertValue } from "@/headless/cell-values"
import type { DataGridOptions } from "@/headless/features"

import { createGrid } from "./create-grid"

const convert = (from: unknown, to: unknown, dataType?: string) => {
  const grid = createGrid<Record<string, unknown>>({
    data: [{ from, to }],
    columns: [
      { accessorKey: "from", dataType: "number" },
      { accessorKey: "to", dataType },
    ],
  })
  const cells = grid.getRowsInDisplayOrder()[0]!.getAllCellsByColumnId()
  type Cell = Parameters<typeof convertValue>[0]
  return convertValue(
    cells.to as unknown as Cell,
    cells.from as unknown as Cell,
    from
  )
}

test("a column without a data type that holds numbers keeps getting numbers", () => {
  expect(convert(5, 1)).toBe(5)
  expect(convert(5, "a")).toBe("5")
})

test("a date column that stores text takes no number", () => {
  expect(convert(5, "2026-01-05", "date")).toBeUndefined()
})

type Row = Record<string, unknown> & { id: string }

function setup(options: Partial<DataGridOptions<Row>>) {
  const transactions: EditTransaction[] = []
  const grid = createGrid<Row>({
    data: [],
    columns: [],
    getRowId: (row) => row.id,
    enableFillHandle: true,
    defaultColumn: { editable: true },
    onEditTransaction: (transaction) => void transactions.push(transaction),
    ...options,
  })
  const select = (rowId: string, columnId: string, toRowId = rowId) =>
    grid.setCellSelection([
      {
        anchorRowId: rowId,
        anchorColumnId: columnId,
        focusRowId: toRowId,
        focusColumnId: columnId,
      },
    ])
  const written = () =>
    transactions.map(({ changes }) => changes.map((change) => change.newValue))
  return { grid, select, written }
}

test("a data type of the app's own reads the text pasted into its lists", () => {
  const { grid, select, written } = setup({
    data: [{ id: "a", scores: [1] }],
    columns: [{ accessorKey: "scores", dataType: "scores" }],
    dataTypes: {
      scores: { format: String, parse: (text) => text.split(",").map(Number) },
    },
  })
  select("a", "scores")
  grid.pasteText("3,4")
  expect(written()).toEqual([[[3, 4]]])
})

test("a data type of the app's own can refuse a number copied from another column", () => {
  const { grid, select, written } = setup({
    data: [{ id: "a", price: 3.5, count: 1 }],
    columns: [
      { accessorKey: "price", dataType: "number" },
      { accessorKey: "count", dataType: "integer" },
    ],
    dataTypes: {
      integer: {
        format: String,
        exportAs: "number",
        parse: (text) => (/^\d+$/.test(text) ? Number(text) : undefined),
      },
    },
  })
  select("a", "price")
  const { text } = grid.copyCellRange()!
  select("a", "count")
  expect(grid.pasteText(text).rejected).toHaveLength(1)
  expect(written()).toEqual([])
})

test("a list goes into an empty cell of its own column, by paste and by fill", () => {
  const { grid, select, written } = setup({
    data: [
      { id: "a", marks: ["red"] },
      { id: "b", marks: null },
    ],
    columns: [{ accessorKey: "marks" }],
  })
  select("a", "marks")
  const { text } = grid.copyCellRange()!
  select("b", "marks")
  grid.pasteText(text)
  grid.fillCellRange("down")
  select("a", "marks")
  grid.fillToCell("b", "marks")
  expect(written()).toEqual([[["red"]], [["red"]], [["red"]]])
})

test("filling from a field a row doesn't have empties the cells", () => {
  const { grid, select, written } = setup({
    data: [{ id: "a" }, { id: "b", name: "kept" }],
    columns: [{ accessorKey: "name" }],
  })
  select("a", "name", "b")
  grid.fillCellRange("down")
  select("a", "name")
  grid.fillToCell("b", "name")
  expect(written()).toEqual([[null], [null]])
})
