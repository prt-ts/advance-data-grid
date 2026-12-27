import type { RowData } from "@tanstack/react-table"
import { expect, test } from "vitest"

import type { GridRow } from "@/headless/features"
import { getRowLevels, getRowParents } from "@/headless/row-levels"

const row = (id: string, depth: number, parentId?: string, open = false) =>
  ({
    id,
    depth,
    parentId,
    getIsExpanded: () => open,
  }) as unknown as GridRow<RowData>

const levelsOf = (rows: (GridRow<RowData> | undefined)[]) => {
  const { parents, ends } = getRowLevels(rows)
  return { parents: [...parents], ends: [...ends] }
}

test("each row knows its open parent, and each parent its last row", () => {
  const rows = [
    row("a", 0),
    row("a1", 1, "a"),
    row("a1x", 2, "a1"),
    row("a2", 1, "a"),
    row("b", 0),
  ]
  expect(levelsOf(rows)).toEqual({
    parents: [-1, 0, 1, 0, -1],
    ends: [3, 2, 2, 3, 4],
  })
  expect(getRowParents(getRowLevels(rows), 2)).toEqual([0, 1])
})

test("rows whose parent isn't among the rows belong to none", () => {
  const rows = [row("a", 0), row("p1", 1, "p"), row("p2", 1, "p"), row("b", 0)]
  expect(levelsOf(rows)).toEqual({
    parents: [-1, -1, -1, -1],
    ends: [0, 1, 2, 3],
  })
})

test("rows not loaded yet belong to the open row before them", () => {
  const rows = [row("a", 0, undefined, true), undefined, undefined, row("b", 0)]
  expect(levelsOf(rows)).toEqual({
    parents: [-1, 0, 0, -1],
    ends: [2, 1, 2, 3],
  })
})
