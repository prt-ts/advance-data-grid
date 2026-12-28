import { expect, test } from "vitest"

import type { DataGridOptions } from "@/headless/features"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { getBuiltInHelpTopics } from "@/shared/help/help-topics"

import { createGrid } from "./create-grid"

interface Item {
  id: string
  name: string
}

const helpText = (options: Partial<DataGridOptions<Item>>) =>
  JSON.stringify(
    getBuiltInHelpTopics(
      createGrid<Item>({
        data: [
          { id: "a", name: "Lamp" },
          { id: "b", name: "Chair" },
        ],
        columns: [{ accessorKey: "name", header: "Name" }],
        getRowId: (item) => item.id,
        ...options,
      }) as unknown as AnyDataGrid
    )
  )

test("Help covers editing only when some cell can be edited", () => {
  const editable = (can: (name: string) => boolean) =>
    helpText({
      defaultColumn: { editable: ({ row }) => can(row.original.name) },
    })
  expect(editable(() => false)).not.toContain("Paste")
  expect(editable((name) => name === "Chair")).toContain("Paste")
})

test("Help names the key that sorts by several columns", () => {
  expect(helpText({})).toContain("Shift+Enter")
  const ctrl = helpText({ multiSortModifier: "ctrl" })
  expect(ctrl).toContain("Mod+Enter")
  expect(ctrl).toContain("Hold Ctrl, or Cmd on a Mac, while you click to sort")
  expect(helpText({ multiSortModifier: "none" })).not.toContain(
    "more than one column"
  )
})

test("Help says nothing of undo when the Grid keeps no edit history", () => {
  const defaultColumn = { editable: true }
  expect(helpText({ defaultColumn })).toMatch(/undo/i)
  expect(helpText({ defaultColumn, editHistoryDepth: 0 })).not.toMatch(/undo/i)
})

test("the Accessibility topic names only what the Grid can do", () => {
  const topic = (options: Partial<DataGridOptions<Item>>) =>
    JSON.stringify(
      (JSON.parse(helpText(options)) as { id: string }[]).find(
        ({ id }) => id === "accessibility"
      )
    )
  expect(topic({})).toContain("With a screen reader")
  expect(topic({})).not.toContain("marked as invalid")
  expect(topic({ defaultColumn: { editable: true } })).toContain(
    "marked as invalid"
  )
})
