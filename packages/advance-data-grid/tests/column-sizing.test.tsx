import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3 },
  { id: "b", product: "Quiet Chair", quantity: 12 },
]

const columns: DataGridColumnDef<Order>[] = [
  {
    accessorKey: "product",
    header: "Product",
    size: 150,
    minSize: 100,
    maxSize: 260,
  },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

const widthOf = (locator: Locator) =>
  locator.element().getBoundingClientRect().width

function resizeHandleOf(header: Locator) {
  const handle = header
    .element()
    .querySelector('[data-slot="data-grid-column-resize-handle"]')
  if (!handle) throw new Error("no resize handle")
  return handle as HTMLElement
}

async function dragHeaderEdge(header: Locator, dx: number) {
  const handle = resizeHandleOf(header)
  const grid = handle.closest('[role="grid"]') as HTMLElement
  const from = handle.getBoundingClientRect()
  const box = grid.getBoundingClientRect()
  const left = box.left + grid.clientLeft
  await userEvent.dragAndDrop(
    page.elementLocator(handle),
    page.elementLocator(grid),
    {
      targetPosition: {
        x: from.left + from.width / 2 - left + dx,
        y: from.top + from.height / 2 - box.top,
      },
    }
  )
}

test("dragging a header edge resizes the column within its min and max widths and does not move it", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      fillWidth={false}
      style={{ height: 300, width: 800 }}
    />
  )
  const header = screen.getByRole("columnheader", { name: "Product" })
  const cell = screen.getByRole("gridcell", { name: "Red Lamp" })
  await expect.element(header).toBeVisible()
  expect(widthOf(header)).toBe(150)

  await dragHeaderEdge(header, 60)
  await expect.poll(() => widthOf(header)).toBe(210)
  expect(widthOf(cell)).toBe(210)

  await dragHeaderEdge(header, 200)
  await expect.poll(() => widthOf(header)).toBe(260)
  expect(widthOf(cell)).toBe(260)

  await dragHeaderEdge(header, -200)
  await expect.poll(() => widthOf(header)).toBe(100)
  expect(widthOf(cell)).toBe(100)
  expect(
    screen
      .getByRole("columnheader")
      .elements()
      .map((element) => element.textContent)
  ).toEqual(["Product", "Quantity"])
})

const textWidthOf = (element: Element) => {
  const context = document.createElement("canvas").getContext("2d")
  if (!context) throw new Error("no canvas")
  context.font = getComputedStyle(element).font
  return context.measureText(element.textContent).width
}

const notes = [
  { id: "a", note: "Short", code: "AB-1234-CD-5678" },
  { id: "b", note: "A rather long note that does not fit", code: "X2" },
]

test("double-clicking a header edge fits the column to its on-screen content", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Notes"
      data={notes}
      columns={[
        { accessorKey: "note", header: "Note", size: 80 },
        { accessorKey: "code", header: "Code", size: 240 },
      ]}
      getRowId={(note) => note.id}
      style={{ height: 300, width: 800 }}
    />
  )
  const note = screen.getByRole("columnheader", { name: "Note" })
  const code = screen.getByRole("columnheader", { name: "Code" })
  const longNote = screen.getByRole("gridcell", { name: /rather long/ })
  const longCode = screen.getByRole("gridcell", { name: "AB-1234-CD-5678" })
  await expect.element(note).toBeVisible()

  await userEvent.dblClick(page.elementLocator(resizeHandleOf(note)))
  const padding = 24
  await expect
    .poll(() => widthOf(note))
    .toBeCloseTo(Math.ceil(textWidthOf(longNote.element())) + padding, 0)
  expect(widthOf(longNote)).toBe(widthOf(note))

  await userEvent.dblClick(page.elementLocator(resizeHandleOf(code)))
  await expect
    .poll(() => widthOf(code))
    .toBeCloseTo(Math.ceil(textWidthOf(longCode.element())) + padding, 0)
  expect(widthOf(code)).toBeLessThan(240)
})

function ControlledSizes() {
  const [columnSizing, setColumnSizing] = useState<
    DataGridState["columnSizing"]
  >({ product: 180 })
  return (
    <>
      <button onClick={() => setColumnSizing({ product: 120 })}>Narrow</button>
      <output aria-label="Sizes">{JSON.stringify(columnSizing)}</output>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        state={{ columnSizing }}
        onColumnSizingChange={setColumnSizing}
        enableColumnFilters={false}
        columnMenuTrigger="none"
        style={{ height: 300, width: 800 }}
      />
    </>
  )
}

test("column sizes can be controlled from outside", async () => {
  const screen = await render(<ControlledSizes />)
  const header = screen.getByRole("columnheader", { name: "Product" })
  const cell = screen.getByRole("gridcell", { name: "Quiet Chair" })
  const sizes = screen.getByRole("status", { name: "Sizes" })
  await expect.element(header).toBeVisible()
  expect(widthOf(header)).toBe(180)

  await dragHeaderEdge(header, 40)
  await expect.element(sizes).toHaveTextContent('{"product":220}')
  expect(widthOf(header)).toBe(220)

  await screen.getByRole("button", { name: "Narrow" }).click()
  await expect.poll(() => widthOf(header)).toBe(120)
  expect(widthOf(cell)).toBe(120)

  await userEvent.dblClick(page.elementLocator(resizeHandleOf(header)))
  await expect.element(sizes).toHaveTextContent('{"product":100}')
})

test("dragging a header edge onto the next header resizes instead of starting a column move", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 800 }}
    />
  )
  const product = screen.getByRole("columnheader", { name: "Product" })
  const quantity = screen.getByRole("columnheader", { name: "Quantity" })
  await expect.element(product).toBeVisible()
  const handle = page.elementLocator(resizeHandleOf(product))

  await userEvent.pointer([{ target: handle, keys: "[MouseLeft>]" }])
  await userEvent.pointer([{ target: quantity, coords: { x: 40, y: 10 } }])
  await userEvent.pointer([{ target: quantity, coords: { x: 60, y: 10 } }])
  await expect.element(product).not.toHaveAttribute("data-dragging")
  await expect.element(quantity).not.toHaveAttribute("data-drop-position")
  await userEvent.pointer([
    { target: quantity, coords: { x: 60, y: 10 }, keys: "[/MouseLeft]" },
  ])

  await expect.poll(() => widthOf(product)).toBeGreaterThan(150)
  expect(
    screen
      .getByRole("columnheader")
      .elements()
      .map((element) => element.textContent)
  ).toEqual(["Product", "Quantity"])
})

test("double-clicking a header edge fits the column in a Tree Data grid too", async () => {
  interface Folder {
    id: string
    name: string
    children?: Folder[]
  }
  const folders: Folder[] = [
    { id: "1", name: "A folder with a rather long name" },
    { id: "2", name: "Short" },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Folders"
      data={folders}
      columns={[{ accessorKey: "name", header: "Name", size: 80 }]}
      getRowId={(folder) => folder.id}
      getSubRows={(folder) => folder.children}
      style={{ height: 300, width: 800 }}
    />
  )
  const name = screen.getByRole("columnheader", { name: "Name" })
  await expect.element(screen.getByRole("treegrid")).toBeVisible()
  await userEvent.dblClick(page.elementLocator(resizeHandleOf(name)))
  await expect.poll(() => widthOf(name)).toBeGreaterThan(150)
})

test("Alt+ArrowRight and Alt+ArrowLeft on a focused header resize its column within its limits", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      fillWidth={false}
      style={{ height: 300, width: 800 }}
    />
  )
  const product = screen.getByRole("columnheader", { name: "Product" })
  await screen.getByRole("gridcell", { name: "Red Lamp" }).click()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(product).toHaveFocus()

  await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}")
  await expect.poll(() => widthOf(product)).toBe(160)
  await expect.element(product).toHaveFocus()
  await userEvent.keyboard("{Alt>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Alt}")
  await expect.poll(() => widthOf(product)).toBe(130)
  for (let i = 0; i < 6; i++)
    await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}")
  await expect.poll(() => widthOf(product)).toBe(100)
})

const widthsOf = (screen: { getByRole: (typeof page)["getByRole"] }) =>
  screen
    .getByRole("columnheader")
    .elements()
    .map((header) => Math.round(header.getBoundingClientRect().width))
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

test("columns share spare width by size, and scroll sideways when there isn't enough", async () => {
  const wide: DataGridColumnDef<Order>[] = [
    { accessorKey: "id", header: "Id", size: 60, enableResizing: false },
    { accessorKey: "product", header: "Product", size: 100 },
    { accessorKey: "quantity", header: "Quantity", size: 200 },
  ]
  const host = (width: number) => (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={wide}
      getRowId={(order) => order.id}
      style={{ height: 300, width }}
    />
  )
  const screen = await render(host(662))
  await expect.poll(() => widthsOf(screen)).toEqual([60, 200, 400])
  const grid = screen.getByRole("grid").element()
  expect(grid.scrollWidth).toBe(grid.clientWidth)
  expect(widthOf(screen.getByRole("gridcell", { name: "Red Lamp" }))).toBe(200)

  await screen.rerender(host(302))
  await expect.poll(() => widthsOf(screen)).toEqual([60, 100, 200])
  expect(grid.scrollWidth).toBe(360)
})

test("while a column is resized the ones before it stay put and the ones after it fill the rest", async () => {
  await page.viewport(1000, 700)
  const received: DataGridState["columnSizing"][] = []
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={["id", "product", "quantity"].map((key) => ({
        accessorKey: key as keyof Order,
        header: key,
        size: 100,
      }))}
      getRowId={(order) => order.id}
      onLayoutChange={(layout) => received.push(layout.columnSizing ?? {})}
      style={{ height: 300, width: 602 }}
    />
  )
  await expect.poll(() => widthsOf(screen)).toEqual([200, 200, 200])
  await dragHeaderEdge(
    screen.getByRole("columnheader", { name: "product" }),
    60
  )
  await expect.poll(() => widthsOf(screen)).toEqual([200, 260, 140])
  expect(sum(widthsOf(screen))).toBe(600)
  // only the resized column's width is saved
  await expect.poll(() => received.at(-1)).toEqual({ product: 260 })
})

test("the resize handle shows while its header cell is hovered", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 400 }}
    />
  )
  const header = screen.getByRole("columnheader", { name: "Product" })
  const line = resizeHandleOf(header).firstElementChild!
  await userEvent.hover(screen.getByRole("gridcell", { name: "Red Lamp" }))
  await expect.poll(() => getComputedStyle(line).opacity).toBe("0")
  await userEvent.hover(
    header.getByRole("button", { name: "Product", exact: true })
  )
  await expect.poll(() => getComputedStyle(line).opacity).toBe("1")
})
