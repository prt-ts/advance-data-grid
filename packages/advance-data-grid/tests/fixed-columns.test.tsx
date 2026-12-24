import "./host-theme.css"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridLayout,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import type { ComponentProps } from "react"
import { expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

interface Item {
  id: string
  code: string
  name: string
  price: number
  total: number
}

const items: Item[] = [
  { id: "a", code: "L1", name: "Lamp", price: 3, total: 6 },
  { id: "b", code: "C1", name: "Chair", price: 1, total: 4 },
]
const plain: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name", size: 200 },
  { accessorKey: "price", header: "Price", size: 200 },
  { accessorKey: "code", header: "Code", size: 200 },
  { accessorKey: "total", header: "Total", size: 200 },
]
const withFixed = plain.map((column): DataGridColumnDef<Item> => {
  if (column.header === "Code") return { ...column, fixed: "start" }
  if (column.header === "Total") return { ...column, fixed: "end" }
  return column
})

const show = (props: Partial<ComponentProps<typeof DataGrid<Item>>>) =>
  render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={plain}
      getRowId={(item) => item.id}
      enableRowSelection
      enableRowDragging
      onRowMove={() => {}}
      style={{ height: 300, width: 500 }}
      {...props}
    />
  )

const shownColumns = () =>
  [
    ...document.querySelectorAll('[data-slot="data-grid-cell"][data-row-id=a]'),
  ].map((cell) => cell.getAttribute("data-column-id"))

const menuButton = (column: string) =>
  page
    .getByRole("columnheader", { name: column, exact: true })
    .getByRole("button", { name: "Column menu" })

async function chooseFromMenu(column: string, item: string) {
  await menuButton(column).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}

test("a column pinned to the start goes after the drag handle and the tick box", async () => {
  const onLayoutChange = vi.fn<(layout: DataGridLayout) => void>()
  await show({ onLayoutChange, columnMenuTrigger: "button" })
  await expect
    .poll(shownColumns)
    .toEqual(["drag", "select", "name", "price", "code", "total"])

  await chooseFromMenu("Price", "Pin to start")
  await expect
    .poll(shownColumns)
    .toEqual(["drag", "select", "price", "name", "code", "total"])
  // the layout to save holds only what the user pinned
  expect(onLayoutChange.mock.lastCall?.[0].columnPinning).toEqual({
    start: ["price"],
    end: [],
  })

  const grid = page.getByRole("grid", { name: "Items" }).element()
  const left = () =>
    grid
      .querySelector('[data-column-id="drag"][data-row-id=a]')!
      .getBoundingClientRect().left
  const before = left()
  grid.scrollLeft = 200
  await expect.poll(() => grid.scrollLeft).toBeGreaterThan(0)
  expect(left()).toBe(before)

  await chooseFromMenu("Price", "Unpin")
  await expect
    .poll(shownColumns)
    .toEqual(["drag", "select", "name", "price", "code", "total"])
})

test("fixed columns stay outside the pinned ones, and offer no pinning", async () => {
  await page.viewport(1100, 600)
  await show({
    style: { height: 300, width: 1000 },
    columns: withFixed,
    columnMenuTrigger: "button",
    initialState: { columnPinning: { start: ["price"], end: ["name"] } },
  })
  await expect
    .poll(shownColumns)
    .toEqual(["drag", "select", "code", "price", "name", "total"])

  await menuButton("Code").click()
  await expect.element(page.getByRole("menu")).toBeVisible()
  await expect
    .element(page.getByRole("menuitem", { name: "Pin to end" }))
    .not.toBeInTheDocument()
})

test("fixed columns ignore pinning state, moves and new column definitions", async () => {
  const { result, act } = await renderHook(() =>
    useDataGrid({
      data: items,
      columns: withFixed.map((column) => ({ ...column })),
      initialState: { columnPinning: { start: ["total", "price"], end: [] } },
    })
  )
  const ids = () =>
    result.current
      .getStartLeafColumns()
      .concat(
        result.current.getCenterLeafColumns(),
        result.current.getEndLeafColumns()
      )
      .map((column) => column.id)

  expect(ids()).toEqual(["code", "price", "name", "total"])
  expect(result.current.getColumn("code")?.getCanPin()).toBe(false)
  expect(result.current.getColumn("code")?.getCanReorder()).toBe(false)
  expect(result.current.getColumn("price")?.getCanPin()).toBe(true)

  await act(() => {
    result.current.getColumn("code")?.pin("end")
    result.current.getColumn("name")?.pin("start")
  })
  expect(ids()).toEqual(["code", "price", "name", "total"])
  expect(result.current.getStartLeafColumns()).toHaveLength(3)
  expect(result.current.getLayout().columnPinning).toEqual({
    start: ["total", "price", "name"],
    end: [],
  })
})

test("a fixed Column Group fixes its columns, unless one says otherwise", async () => {
  const { result } = await renderHook(() =>
    useDataGrid<Item>({
      data: items,
      columns: [
        { accessorKey: "name", header: "Name" },
        {
          id: "keys",
          header: "Keys",
          fixed: "start",
          columns: [
            { accessorKey: "id", header: "Id" },
            { accessorKey: "code", header: "Code", fixed: false },
          ],
        },
      ],
    })
  )
  const grid = result.current
  expect(grid.getStartLeafColumns().map(({ id }) => id)).toEqual(["id"])
  expect(grid.getColumn("id")?.getCanPin()).toBe(false)
  expect(grid.getColumn("code")?.getCanPin()).toBe(true)
})
