import { expect, test } from "vitest"

import { convertValue } from "@/headless/cell-values"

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
