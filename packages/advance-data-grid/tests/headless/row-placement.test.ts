import type { RowData } from "@tanstack/react-table"
import { expect, test } from "vitest"

import { placeRows } from "@/headless/row-placement"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"

const row = (id: string, detailOpen = false) => ({
  id,
  getIsDetailRowOpen: () => detailOpen,
})

const area = (count: number, height = count * 30) => ({
  starts: Array.from({ length: count }, (_, i) => i * 30),
  sizes: Array.from({ length: count }, () => 30),
  height,
  getRowsHeight: (_: number, rows: number) => rows * 30,
})

// 40px header, one row pinned at each edge, three centre rows; the second has a 100px Detail Row
function layout(overrides: object = {}) {
  return {
    rows: [row("a"), row("b", true), row("c")],
    topRows: [row("top")],
    bottomRows: [row("bottom")],
    topLayout: area(1),
    bottomLayout: area(1),
    grandTotal: null,
    loading: false,
    headerRowCount: 1,
    headerBlockHeight: 40,
    insets: { top: 70, bottom: 30, start: 0, end: 0 },
    measureRows: false,
    estimatedRowHeight: 30,
    virtualRows: [
      { key: "a", index: 0, start: 70, size: 30 },
      { key: "b", index: 1, start: 100, size: 130 },
      { key: "c", index: 2, start: 230, size: 30 },
    ],
    stickyRowId: undefined,
    detailRowCount: 1,
    getDetailRowsBefore: (index: number) => (index > 1 ? 1 : 0),
    getRowHeight: () => 30,
    getRowsHeight: () => 0,
    getGroupPlace: () => undefined,
    getCoveredTop: () => 70,
    rowVirtualizer: { measureElement: () => {} },
    ...overrides,
  } as unknown as DataGridVirtualizer<RowData>
}

const ariaIndexes = (rows: { placement: { ariaRowIndex: number } }[]) =>
  rows.map(({ placement }) => placement.ariaRowIndex)

test("aria-rowindex counts the header, pinned rows and Detail Rows", () => {
  const placed = placeRows(layout())
  expect(ariaIndexes(placed.top)).toEqual([2])
  // the Detail Row under "b" takes 5
  expect(ariaIndexes(placed.center)).toEqual([3, 4, 6])
  expect(ariaIndexes(placed.bottom)).toEqual([7])
})

test("the grand-total row takes its place after the pinned rows of its area", () => {
  const grandTotal = { start: 30, size: 30 }
  const top = placeRows(
    layout({ grandTotal: { ...grandTotal, position: "top" } })
  )
  expect(top.grandTotal?.ariaRowIndex).toBe(3)
  expect(ariaIndexes(top.center)).toEqual([4, 5, 7])

  const bottom = placeRows(
    layout({ grandTotal: { ...grandTotal, position: "bottom" } })
  )
  expect(ariaIndexes(bottom.center)).toEqual([3, 4, 6])
  expect(bottom.grandTotal?.ariaRowIndex).toBe(8)
})

test("only the editing row sticks, between the pinned rows", () => {
  const placed = placeRows(layout({ stickyRowId: "b" }))
  expect(placed.center.map((r) => r.placement.stickyBottom)).toEqual([
    undefined,
    30,
    undefined,
  ])
  expect(placed.sticky).toMatchObject({
    index: 1,
    stickyTop: 70,
    size: 130,
    rowHeight: 30,
  })
})

test("merged cells see top, centre and bottom rows as one run", () => {
  const { top, center, bottom } = placeRows(layout())
  expect(
    [...top, ...center, ...bottom].map((r) => r.placement.spanRowIndex)
  ).toEqual([0, 1, 2, 3, 4])
})

test("rows not loaded yet and Loading Skeletons keep their place without a row", () => {
  const holes = placeRows(layout({ rows: [row("a"), undefined, row("c")] }))
  expect(holes.center.map((r) => r.row?.id)).toEqual(["a", undefined, "c"])
  const loading = placeRows(layout({ loading: true }))
  expect(loading.center.map((r) => r.row)).toEqual([
    undefined,
    undefined,
    undefined,
  ])
})
