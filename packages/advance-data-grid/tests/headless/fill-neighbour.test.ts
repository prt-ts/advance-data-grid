import { expect, test } from "vitest"

import type { EditTransaction } from "@/headless/cell-editing-feature"

import { createGrid } from "./create-grid"

test("a one-cell fill leaves a neighbour hidden under a merged cell alone", () => {
  const transactions: EditTransaction[] = []
  const grid = createGrid({
    data: [{ id: "a", label: "Total", hidden: "secret", note: "n" }],
    columns: [
      { accessorKey: "label", spanColumns: () => 2 },
      { accessorKey: "hidden" },
      { accessorKey: "note" },
    ],
    getRowId: (row) => row.id,
    defaultColumn: { editable: true },
    enableFillHandle: true,
    onEditTransaction: (transaction) => void transactions.push(transaction),
  })
  grid.setCellSelection([
    {
      anchorRowId: "a",
      anchorColumnId: "note",
      focusRowId: "a",
      focusColumnId: "note",
    },
  ])
  expect(
    grid
      .getRowsInDisplayOrder()[0]!
      .getAllCellsByColumnId()
      .hidden!.getIsCovered()
  ).toBe(true)
  grid.fillCellRange("right")
  expect(transactions).toHaveLength(0)
})
