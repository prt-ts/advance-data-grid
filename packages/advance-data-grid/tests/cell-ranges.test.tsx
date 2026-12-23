import {
  DataGrid,
  functionalUpdate,
  type CellSelectionState,
  type DataGridColumnDef,
  type DataGridProps,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  units: number
  price: number
}

const sales: Sale[] = [
  { id: "s1", region: "North", units: 3, price: 10 },
  { id: "s2", region: "South", units: 12, price: 20 },
  { id: "s3", region: "East", units: 5, price: 30 },
  { id: "s4", region: "West", units: 8, price: 40 },
]

const saleColumns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", size: 100 },
  { accessorKey: "units", header: "Units", dataType: "number", size: 100 },
  { accessorKey: "price", header: "Price", dataType: "number", size: 100 },
]

const selectedNames = (grid: Locator) =>
  [...grid.element().querySelectorAll('[role="gridcell"][aria-selected="true"]')].map(
    (cell) => cell.textContent
  )

function SalesGrid({
  initial = [],
  onChange,
  ...props
}: Partial<DataGridProps<Sale>> & {
  initial?: CellSelectionState
  onChange?: (selection: CellSelectionState) => void
}) {
  const [cellSelection, setCellSelection] = useState(initial)
  return (
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={saleColumns}
      getRowId={(sale) => sale.id}
      state={{ cellSelection }}
      onCellSelectionChange={(updater) => {
        setCellSelection((old) => {
          const next = functionalUpdate(updater, old)
          onChange?.(next)
          return next
        })
      }}
      style={{ height: 300, width: 400 }}
      {...props}
    />
  )
}

test("Shift+arrows select a Cell Range from the Focused Cell", async () => {
  const changes: CellSelectionState[] = []
  const screen = await render(
    <SalesGrid onChange={(selection) => changes.push(selection)} />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "South" }).click()

  await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}")

  await expect.poll(() => selectedNames(grid)).toEqual(["South", "12", "East", "5"])
  expect(changes.at(-1)).toEqual([
    {
      anchorRowId: "s2",
      anchorColumnId: "region",
      focusRowId: "s3",
      focusColumnId: "units",
    },
  ])
  await expect
    .element(grid.getByRole("gridcell", { name: "South" }))
    .toHaveFocus()

  await userEvent.keyboard("{ArrowDown}")
  await expect.poll(() => selectedNames(grid)).toEqual([])
  await expect
    .element(grid.getByRole("gridcell", { name: "East" }))
    .toHaveFocus()
})

test("dragging selects a Cell Range and Ctrl/Cmd adds another", async () => {
  const changes: CellSelectionState[] = []
  const screen = await render(
    <SalesGrid onChange={(selection) => changes.push(selection)} />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const cell = (name: string) => grid.getByRole("gridcell", { name, exact: true })

  await userEvent.pointer([
    { target: cell("3"), keys: "[MouseLeft>]" },
    { target: cell("20") },
    { target: cell("30") },
    { target: cell("30"), keys: "[/MouseLeft]" },
  ])
  await expect
    .poll(() => selectedNames(grid))
    .toEqual(["3", "10", "12", "20", "5", "30"])
  await expect.element(cell("3")).toHaveFocus()

  await cell("West").click({ modifiers: ["ControlOrMeta"] })
  await expect
    .poll(() => selectedNames(grid))
    .toEqual(["3", "10", "12", "20", "5", "30", "West"])
  expect(changes.at(-1)).toEqual([
    {
      anchorRowId: "s1",
      anchorColumnId: "units",
      focusRowId: "s3",
      focusColumnId: "price",
    },
    {
      anchorRowId: "s4",
      anchorColumnId: "region",
      focusRowId: "s4",
      focusColumnId: "region",
    },
  ])
  await expect.element(cell("West")).toHaveFocus()

  await cell("North").click({ modifiers: ["Shift"] })
  await expect
    .poll(() => selectedNames(grid))
    .toEqual([
      ...["North", "3", "10", "South", "12", "20"],
      ...["East", "5", "30", "West"],
    ])
  await expect.element(cell("West")).toHaveFocus()
})

const manySales: Sale[] = Array.from({ length: 200 }, (_, i) => ({
  id: `m${i}`,
  region: `Region ${i}`,
  units: i,
  price: i * 2,
}))

test("dragging past the bottom edge scrolls and keeps extending the range", async () => {
  const changes: CellSelectionState[] = []
  const screen = await render(
    <div>
      <SalesGrid
        data={manySales}
        onChange={(selection) => changes.push(selection)}
      />
      <div data-testid="below" style={{ height: 200 }} />
    </div>
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const scroller = grid.element() as HTMLElement

  await userEvent.pointer([
    {
      target: grid.getByRole("gridcell", { name: "Region 1", exact: true }),
      keys: "[MouseLeft>]",
    },
    { target: grid.getByRole("gridcell", { name: "Region 2", exact: true }) },
    { target: page.getByTestId("below") },
  ])
  await expect.poll(() => scroller.scrollTop).toBeGreaterThan(300)
  await userEvent.pointer([{ target: page.getByTestId("below"), keys: "[/MouseLeft]" }])
  const scrolledTo = scroller.scrollTop

  const range = changes.at(-1)![0]!
  expect(range).toMatchObject({ anchorRowId: "m1", anchorColumnId: "region" })
  expect(Number(range.focusRowId.slice(1))).toBeGreaterThan(10)
  await expect
    .element(grid.getByRole("gridcell", { name: range.focusRowId.replace("m", "Region "), exact: true }))
    .toHaveAttribute("aria-selected", "true")

  // released: no more scrolling
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(scroller.scrollTop).toBe(scrolledTo)
})

const outline = (cell: Locator) => {
  const element = cell
    .element()
    .querySelector('[data-slot="data-grid-range-outline"]')
  if (!element) return null
  const style = getComputedStyle(element)
  return [
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
  ].join(" ")
}

test("a Cell Range across pinned columns and pinned rows is drawn as one block", async () => {
  const screen = await render(
    <SalesGrid
      initialState={{
        columnPinning: { start: ["price"], end: [] },
        rowPinning: { top: ["s4"], bottom: [] },
      }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const cell = (name: string) => grid.getByRole("gridcell", { name, exact: true })
  // display order: Price | Region | Units, rows West (pinned top), North, South, East
  await cell("40").click()
  await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}")

  await expect
    .poll(() => selectedNames(grid).sort())
    .toEqual(["10", "40", "North", "West"])
  expect(outline(cell("40"))).toBe("2px 0px 0px 2px")
  expect(outline(cell("West"))).toBe("2px 2px 0px 0px")
  expect(outline(cell("10"))).toBe("0px 0px 2px 2px")
  expect(outline(cell("North"))).toBe("0px 2px 2px 0px")
  expect(outline(cell("8"))).toBeNull()
})
