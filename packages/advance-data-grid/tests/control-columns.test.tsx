import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Item {
  id: string
  name: string
  price: number
}

const items: Item[] = [
  { id: "a", name: "Lamp", price: 3 },
  { id: "b", name: "Chair", price: 1 },
  { id: "c", name: "Desk", price: 2 },
]
const columns: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name", size: 130 },
  { accessorKey: "price", header: "Price", dataType: "number", size: 130 },
]

beforeEach(async () => {
  await render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={columns}
      getRowId={(item) => item.id}
      enableRowSelection
      enableRowDragging
      enableFillHandle
      onRowMove={() => {}}
      style={{ height: 300, width: 500 }}
    />
  )
  await expect.element(cell("Lamp")).toBeVisible()
})

const cell = (name: string) => page.getByRole("gridcell", { name, exact: true })
const at = (rowId: string, columnId: string) =>
  document.querySelector<HTMLElement>(
    `[data-slot="data-grid-cell"][data-row-id="${rowId}"][data-column-id="${columnId}"]`
  )!
const selected = () =>
  [...document.querySelectorAll('[role="gridcell"][aria-selected="true"]')].map(
    (node) => node.textContent
  )

const press = (node: HTMLElement, type: string, init: MouseEventInit = {}) =>
  node.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }))

test("dragging over drag handles and tick boxes selects no cells", async () => {
  const ids = ["drag", ...columnIds()].slice(0, 2)
  for (const id of ids) {
    press(at("a", id), "mousedown")
    press(at("b", id), "mouseover")
    press(at("c", id), "mouseover")
    press(at("c", id), "mouseup")
  }
  await new Promise((resolve) => requestAnimationFrame(resolve))
  expect(selected()).toEqual([])
  expect(
    document.querySelector('[data-slot="data-grid-fill-handle"]')
  ).toBeNull()
})

function columnIds() {
  return [
    ...document.querySelectorAll('[data-slot="data-grid-cell"][data-row-id=a]'),
  ]
    .map((node) => node.getAttribute("data-column-id")!)
    .filter((id) => id !== "drag")
}

test("a range from the keyboard stops at the first data column", async () => {
  await cell("1").click()
  await userEvent.keyboard("{Shift>}{Home}{/Shift}")
  await expect.poll(selected).toEqual(["Chair", "1"])
  await userEvent.keyboard("{Shift>}{ArrowLeft}{ArrowDown}{/Shift}")
  await expect.poll(selected).toEqual(["Chair", "1", "Desk", "2"])
})

test("control cells still take focus, and Shift+arrows select nothing there", async () => {
  await cell("Lamp").click()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.poll(() => document.activeElement).toBe(at("a", columnIds()[0]!))
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  expect(selected()).toEqual([])
  await cell("1").click({ modifiers: ["Shift"] })
  await expect.poll(selected).toEqual(["Lamp", "3", "Chair", "1"])
})
