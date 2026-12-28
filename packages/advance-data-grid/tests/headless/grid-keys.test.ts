import { expect, test } from "vitest"

import {
  getGridKeyAction,
  type GridFocusPosition,
  type GridKey,
} from "@/shared/data-grid-keys"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { createGrid } from "./create-grid"

function setup() {
  const grid = createGrid({
    data: [
      { id: "a", name: "Lamp", done: false },
      { id: "b", name: "Chair", done: true },
    ],
    columns: [
      { accessorKey: "id" },
      { accessorKey: "name", editable: true },
      {
        accessorKey: "done",
        dataType: "boolean",
        cellEditor: "checkbox",
        editable: true,
      },
    ],
    getRowId: (row) => row.id,
    enableFillHandle: true,
  }) as unknown as AnyDataGrid
  const press = (
    columnId: string,
    key: string,
    modifiers: Partial<GridKey> = {},
    onCell = true
  ) => {
    grid.setFocusedCell("a", columnId)
    return getGridKeyAction(
      grid,
      {
        key,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        ...modifiers,
      },
      {
        position: grid.getFocusPosition() as GridFocusPosition,
        onCell,
        canOpenCellMenu: true,
      }
    )
  }
  return { grid, press }
}

test("typing, Enter and F2 edit an editable cell only", () => {
  const { press } = setup()
  expect(press("name", "x")).toEqual({ kind: "edit", startKey: "x" })
  expect(press("name", "Enter")).toEqual({ kind: "edit", startKey: "" })
  expect(press("name", "F2")).toEqual({ kind: "edit", startKey: "" })
  expect(press("name", "x", { isComposing: true })).toBeUndefined()
  expect(press("id", "x")).toBeUndefined()
  // on a control in the cell, the key belongs to the control
  expect(press("name", "Enter", {}, false)).toBeUndefined()
})

test("Space toggles an in-place editor before it would start an edit", () => {
  const { press } = setup()
  expect(press("done", " ")).toEqual({ kind: "toggleValue" })
  expect(press("name", " ")).toEqual({ kind: "edit", startKey: " " })
})

test("Ctrl shortcuts win over typing", () => {
  const { press } = setup()
  const ctrlKey = true
  expect(press("name", "d", { ctrlKey })).toEqual({
    kind: "fill",
    direction: "down",
  })
  expect(press("name", "z", { ctrlKey })).toEqual({
    kind: "history",
    action: "undo",
  })
})

test("arrows move, and with Shift extend the Cell Range", () => {
  const { press } = setup()
  expect(press("name", "ArrowDown")).toEqual({ kind: "move", move: "down" })
  expect(press("name", "ArrowDown", { shiftKey: true })).toEqual({
    kind: "extendRange",
    move: "down",
  })
})

test("Alt with Left or Right only moves", () => {
  const { press } = setup()
  const altKey = true
  expect(press("name", "ArrowRight", { altKey })).toEqual({
    kind: "move",
    move: "right",
  })
  expect(press("name", "ArrowUp", { altKey })).toBeUndefined()
})

test("Escape cancels a pending cut and is otherwise left alone, like Tab", () => {
  const { grid, press } = setup()
  expect(press("name", "Escape")).toBeUndefined()
  expect(press("name", "Tab")).toBeUndefined()
  grid.cutCellRange()
  expect(press("name", "Escape")).toEqual({ kind: "cancelCut" })
})

test("the menu key and Shift+F10 open the cell menu", () => {
  const { press } = setup()
  expect(press("name", "ContextMenu")).toEqual({ kind: "openCellMenu" })
  expect(press("name", "F10", { shiftKey: true })).toEqual({
    kind: "openCellMenu",
  })
})

test("Ctrl+Space selects the column, before Space toggles anything", () => {
  const { press } = setup()
  expect(press("done", " ", { ctrlKey: true })).toEqual({
    kind: "selectColumns",
  })
})
