import "./host-theme.css"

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
  [
    ...grid
      .element()
      .querySelectorAll('[role="gridcell"][aria-selected="true"]'),
  ].map((cell) => cell.textContent)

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

  await expect
    .poll(() => selectedNames(grid))
    .toEqual(["South", "12", "East", "5"])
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
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })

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
  await userEvent.pointer([
    { target: page.getByTestId("below"), keys: "[/MouseLeft]" },
  ])
  const scrolledTo = scroller.scrollTop

  const range = changes.at(-1)![0]!
  expect(range).toMatchObject({ anchorRowId: "m1", anchorColumnId: "region" })
  expect(Number(range.focusRowId.slice(1))).toBeGreaterThan(10)
  await expect
    .element(
      grid.getByRole("gridcell", {
        name: range.focusRowId.replace("m", "Region "),
        exact: true,
      })
    )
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
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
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

const statusItems = (bar: Locator) =>
  [
    ...bar
      .element()
      .querySelectorAll('[data-slot="data-grid-status-bar-item"]'),
  ].map((item) => item.textContent)

test("the status bar sums up the selected cells", async () => {
  const screen = await render(<SalesGrid statusBar />)
  const grid = screen.getByRole("grid", { name: "Sales" })
  const bar = screen.getByRole("group", { name: "Status bar" })
  await grid.getByRole("gridcell", { name: "South" }).click()
  expect(statusItems(bar)).toEqual([])

  await userEvent.keyboard(
    "{Shift>}{ArrowRight}{ArrowRight}{ArrowDown}{/Shift}"
  )
  // South, 12, 20, East, 5, 30
  await expect
    .poll(() => statusItems(bar))
    .toEqual(["Count: 6", "Sum: 67", "Average: 16.75", "Min: 5", "Max: 30"])

  // text cells only: count, no figures
  await userEvent.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}")
  await expect.poll(() => statusItems(bar)).toEqual(["Count: 2"])
})

test("figures from one column use its format, and Cell Ranges can be set from outside", async () => {
  const screen = await render(
    <SalesGrid
      statusBar
      columns={[
        { accessorKey: "region", header: "Region" },
        {
          accessorKey: "price",
          header: "Price",
          dataType: "currency",
          formatOptions: { currency: "EUR" },
        },
      ]}
      initial={[
        {
          anchorRowId: "s1",
          anchorColumnId: "price",
          focusRowId: "s2",
          focusColumnId: "price",
        },
        {
          anchorRowId: "s4",
          anchorColumnId: "price",
          focusRowId: "s4",
          focusColumnId: "price",
        },
      ]}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const bar = screen.getByRole("group", { name: "Status bar" })
  await expect
    .poll(() => selectedNames(grid))
    .toEqual(["€10.00", "€20.00", "€40.00"])
  expect(statusItems(bar)).toEqual([
    "Count: 3",
    "Sum: €70.00",
    "Average: €23.33",
    "Min: €10.00",
    "Max: €40.00",
  ])
})

test("in right-to-left grids Shift+ArrowLeft extends towards the end and outlines mirror", async () => {
  const screen = await render(<SalesGrid direction="rtl" />)
  const grid = screen.getByRole("grid", { name: "Sales" })
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
  await cell("North").click()
  await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}")

  await expect.poll(() => selectedNames(grid)).toEqual(["North", "3"])
  // North sits at the right: its outer (right) side is outlined
  expect(outline(cell("North"))).toBe("2px 2px 2px 0px")
  expect(outline(cell("3"))).toBe("2px 0px 2px 2px")
})

const editableColumns = saleColumns.map((column) => ({
  ...column,
  editable: true,
}))

test("Shift+arrows extend a range on editable cells, while Shift+Space and Ctrl/Cmd keys never start an edit", async () => {
  const screen = await render(<SalesGrid columns={editableColumns} />)
  const grid = screen.getByRole("grid", { name: "Sales" })
  const south = grid.getByRole("gridcell", { name: "South" })
  await south.click()
  const editor = () => grid.getByRole("textbox").query()

  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}")
  await expect.poll(() => selectedNames(grid)).toEqual(["South", "12"])
  expect(editor()).toBeNull()

  await userEvent.keyboard("{Shift>}{ }{/Shift}")
  await userEvent.keyboard("{ControlOrMeta>}c{/ControlOrMeta}")
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}")
  await userEvent.keyboard("{Control>}x{/Control}")
  expect(editor()).toBeNull()
  await expect.element(south).toHaveTextContent("South")

  await userEvent.keyboard("{Enter}")
  await expect.element(grid.getByRole("textbox")).toHaveFocus()
})

test("clicking inside an open Cell Editor keeps it open and focused", async () => {
  const screen = await render(<SalesGrid columns={editableColumns} />)
  const grid = screen.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "South" }).click()
  await userEvent.keyboard("{Enter}")
  const editor = grid.getByRole("textbox", { name: "Edit Region" })
  await expect.element(editor).toHaveFocus()
  await userEvent.keyboard("{End}ern")

  const input = editor.element() as HTMLInputElement
  await editor.click({ position: { x: 2, y: 5 } })
  await expect.element(editor).toHaveFocus()
  expect(input.selectionStart).toBe(0)
  await expect.element(editor).toHaveValue("Southern")
  expect(selectedNames(grid)).toEqual([])
})

test("Find matches stay highlighted inside a selected Cell Range", async () => {
  const screen = await render(<SalesGrid />)
  const grid = screen.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "North" }).click()
  await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{ArrowDown}{/Shift}")
  await expect
    .poll(() => selectedNames(grid))
    .toEqual(["North", "3", "South", "12", "East", "5"])

  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  await userEvent.keyboard("th")
  const south = grid.getByRole("gridcell", { name: "South" })
  const north = grid.getByRole("gridcell", { name: "North" })
  const east = grid.getByRole("gridcell", { name: "East" })
  await expect.element(south).toHaveAttribute("data-find-match")
  await expect.element(north).toHaveAttribute("data-find-match")
  // "East" matches until the second letter is searched
  await expect.element(east).not.toHaveAttribute("data-find-match")
  expect(south.element().getAttribute("aria-selected")).toBe("true")
  const background = (cell: Locator) =>
    getComputedStyle(cell.element()).backgroundColor
  expect(background(south)).not.toBe(background(east))
})

test("the grand-total row stays out of Cell Ranges, the status bar and Find", async () => {
  const screen = await render(
    <SalesGrid
      statusBar
      grandTotalRow="bottom"
      columns={[
        saleColumns[0]!,
        { ...saleColumns[1]!, aggregationFn: "sum" },
        saleColumns[2]!,
      ]}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const bar = screen.getByRole("group", { name: "Status bar" })
  const total = grid
    .element()
    .querySelector('[data-slot="data-grid-grand-total-row"]')!
  await expect.poll(() => total.textContent).toContain("28")

  await grid.getByRole("gridcell", { name: "3", exact: true }).click()
  await userEvent.keyboard(
    "{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}"
  )
  await expect
    .poll(() => statusItems(bar))
    .toEqual(["Count: 4", "Sum: 28", "Average: 7", "Min: 3", "Max: 12"])
  expect(total.querySelector('[aria-selected="true"]')).toBeNull()

  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  await userEvent.keyboard("28")
  const status = screen
    .getByRole("search")
    .element()
    .querySelector("[aria-live]")!
  await expect.poll(() => status.textContent).toBe("No matches")
  expect(total.querySelector("[data-find-match]")).toBeNull()
})
