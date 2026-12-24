import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { render, renderHook } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  rep: string
  amount: number
}

const sales: Sale[] = [
  { id: "1", region: "East", rep: "Ana", amount: 10 },
  { id: "2", region: "East", rep: "Ben", amount: 20 },
  { id: "3", region: "East", rep: "Cy", amount: 30 },
  { id: "4", region: "West", rep: "Dee", amount: 40 },
]

const saleColumns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", spanRows: true },
  { accessorKey: "rep", header: "Rep" },
  { accessorKey: "amount", header: "Amount", dataType: "number" },
]

const rowHeight = 30

function box(element: Element) {
  return element.getBoundingClientRect()
}

test("a column that spans rows merges repeated values into one cell", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={saleColumns}
      getRowId={(sale) => sale.id}
      rowHeight={rowHeight}
      style={{ height: 400, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })

  const east = grid.getByRole("gridcell", { name: "East" })
  await expect.element(east).toBeVisible()
  expect(east.elements()).toHaveLength(1)
  await expect.element(east).toHaveAttribute("aria-rowspan", "3")
  expect(box(east.element()).height).toBe(3 * rowHeight)

  const firstRow = grid.getByRole("row", { name: /Ana/ }).element()
  const thirdRow = grid.getByRole("row", { name: /Cy/ }).element()
  expect(box(east.element()).top).toBe(box(firstRow).top)
  expect(box(east.element()).bottom).toBe(box(thirdRow).bottom)

  const west = grid.getByRole("gridcell", { name: "West" })
  await expect.element(west).not.toHaveAttribute("aria-rowspan")
  expect(box(west.element()).height).toBeLessThanOrEqual(rowHeight)
  expect(box(west.element()).left).toBe(box(east.element()).left)
})

interface Line {
  id: string
  quarter: string
  label: string
  note: string
  amount: number
  isTotal?: boolean
}

const lines: Line[] = [
  { id: "1", quarter: "Q1", label: "Jan", note: "-", amount: 1 },
  { id: "2", quarter: "q1", label: "Feb", note: "-", amount: 2 },
  { id: "3", quarter: "Q2", label: "Apr", note: "-", amount: 3 },
  {
    id: "4",
    quarter: "All",
    label: "Grand total",
    note: "",
    amount: 6,
    isTotal: true,
  },
]

const lineColumns: DataGridColumnDef<Line>[] = [
  {
    accessorKey: "quarter",
    header: "Quarter",
    spanRows: ({ anchorValue, value }) =>
      String(anchorValue).toLowerCase() === String(value).toLowerCase(),
  },
  {
    accessorKey: "label",
    header: "Label",
    size: 120,
    spanColumns: ({ row }) => (row.original.isTotal ? 2 : 1),
  },
  { accessorKey: "note", header: "Note", size: 80 },
  { accessorKey: "amount", header: "Amount", dataType: "number" },
]

test("columns span rows by a rule and span columns by a rule", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Lines"
      data={lines}
      columns={lineColumns}
      getRowId={(line) => line.id}
      rowHeight={rowHeight}
      fillWidth={false}
      style={{ height: 400, width: 800 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Lines" })

  const q1 = grid.getByRole("gridcell", { name: "Q1" })
  await expect.element(q1).toHaveAttribute("aria-rowspan", "2")
  expect(
    grid.getByRole("gridcell", { name: "q1", exact: true }).query()
  ).toBeNull()
  expect(box(q1.element()).height).toBe(2 * rowHeight)

  const total = grid.getByRole("gridcell", { name: "Grand total" })
  await expect.element(total).toHaveAttribute("aria-colspan", "2")
  expect(box(total.element()).width).toBe(200)
  const totalRow = grid.getByRole("row", { name: /Grand total/ })
  expect(totalRow.getByRole("gridcell").elements()).toHaveLength(3)
  const totalAmount = totalRow.getByRole("gridcell", { name: "6" }).element()
  expect(box(totalAmount).left).toBe(box(total.element()).right)
  await expect
    .element(totalRow.getByRole("gridcell", { name: "6" }))
    .toHaveAttribute("aria-colindex", "4")
})

interface Reading {
  id: string
  block: string
  index: number
  values: number[]
}

const readings: Reading[] = Array.from({ length: 1000 }, (_, i) => ({
  id: String(i),
  block: `Block ${Math.floor(i / 200)}`,
  index: i,
  values: Array.from({ length: 30 }, (_, c) => c),
}))

const readingColumns: DataGridColumnDef<Reading>[] = [
  { accessorKey: "block", header: "Block", spanRows: true, size: 100 },
  {
    id: "label",
    header: "Label",
    accessorFn: (reading) =>
      reading.index % 100 === 99
        ? `Summary ${reading.index}`
        : `Row ${reading.index}`,
    spanColumns: ({ row }) => (row.original.index % 100 === 99 ? Infinity : 1),
    size: 100,
  },
  ...Array.from({ length: 30 }, (_, c): DataGridColumnDef<Reading> => ({
    id: `v${c}`,
    header: `V${c}`,
    accessorFn: (reading) => reading.values[c],
    size: 100,
  })),
]

async function renderReadings() {
  const screen = await render(
    <DataGrid
      aria-label="Readings"
      data={readings}
      columns={readingColumns}
      getRowId={(reading) => reading.id}
      rowHeight={rowHeight}
      headerHeight={40}
      style={{ height: 340, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Readings" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Block 0" }))
    .toBeVisible()
  return { grid, scroller: grid.element() as HTMLElement }
}

test("a merged cell whose first row is scrolled above the view still draws, once", async () => {
  const { grid, scroller } = await renderReadings()

  scroller.scrollTop = 150 * rowHeight
  await expect
    .element(grid.getByRole("gridcell", { name: "Row 150", exact: true }))
    .toBeVisible()

  const block = grid.getByRole("gridcell", { name: "Block 0" })
  expect(block.elements()).toHaveLength(1)
  await expect.element(block).toBeVisible()
  const view = box(scroller)
  const blockBox = box(block.element())
  expect(blockBox.top).toBeLessThanOrEqual(view.top + 40)
  const row150 = grid.getByRole("gridcell", { name: "Row 150", exact: true })
  expect(blockBox.bottom - box(row150.element()).top).toBe(50 * rowHeight)
  const rowSpan = Number(block.element().getAttribute("aria-rowspan"))
  const firstRendered = Number(
    block.element().closest("[role=row]")?.getAttribute("aria-rowindex")
  )
  expect(firstRendered + rowSpan - 1).toBe(1 + 200)

  const label = block
    .element()
    .querySelector("[data-slot=data-grid-cell-content]")
  const headerRow = grid.getByRole("row", { name: /Block/ }).first().element()
  expect(box(label!).top).toBe(box(headerRow).bottom)
  const insideLaterRow = document.elementFromPoint(
    50,
    box(row150.element()).top + 15
  )
  expect(block.element().contains(insideLaterRow)).toBe(true)

  scroller.scrollTop = 450 * rowHeight
  await expect
    .element(grid.getByRole("gridcell", { name: "Block 2" }))
    .toBeVisible()
  expect(grid.getByRole("gridcell", { name: "Block 0" }).query()).toBeNull()
})

test("a cell spanning columns draws when its first column is scrolled out of view", async () => {
  const { grid, scroller } = await renderReadings()

  scroller.scrollTop = 90 * rowHeight
  scroller.scrollLeft = 1500
  const summary = grid.getByRole("gridcell", { name: "Summary 99" })
  await expect.element(summary).toBeVisible()
  expect(summary.elements()).toHaveLength(1)
  const summaryRow = grid.getByRole("row", { name: /Summary 99/ })
  expect(summaryRow.getByRole("gridcell").elements()).toHaveLength(1)
  const view = box(scroller)
  expect(box(summary.element()).left).toBeLessThanOrEqual(view.left)
  expect(box(summary.element()).right).toBeGreaterThanOrEqual(view.right)
})

test("moving the focused cell and selecting a Cell Range treat a merged cell as one", async () => {
  const { result, act } = await renderHook(() =>
    useDataGrid({
      data: sales,
      columns: saleColumns,
      getRowId: (sale) => sale.id,
    })
  )
  const focused = () => {
    const cell = result.current.getFocusedCell()
    return cell && `${cell.row.id}:${cell.column.id}`
  }

  await act(() => result.current.setFocusedCell("1", "region"))
  await act(() => result.current.moveCellSelection("down"))
  expect(focused()).toBe("4:region")
  await act(() => result.current.moveCellSelection("up"))
  expect(focused()).toBe("1:region")
  await act(() => result.current.setFocusedCell("3", "rep"))
  await act(() => result.current.moveCellSelection("left"))
  expect(focused()).toBe("1:region")

  await act(() =>
    result.current.selectCellRange({
      anchorRowId: "2",
      anchorColumnId: "region",
      focusRowId: "2",
      focusColumnId: "region",
    })
  )
  expect(result.current.getSelectedCellCount()).toBe(1)
  expect(result.current.getCellSelectionRowIds()).toEqual(["1", "2", "3"])

  await act(() =>
    result.current.selectCellRange({
      anchorRowId: "2",
      anchorColumnId: "rep",
      focusRowId: "2",
      focusColumnId: "region",
    })
  )
  expect(result.current.getSelectedCellCount()).toBe(4)
  expect(result.current.getSelectedCellRangesData()).toEqual([
    [
      ["East", "Ana"],
      ["East", "Ben"],
      ["East", "Cy"],
    ],
  ])
})

test("merged cells stay under pinned columns, and pinned merged cells stay on top", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Pinned readings"
      data={readings}
      columns={[
        readingColumns[0]!,
        {
          id: "five",
          header: "Five",
          accessorFn: (reading) => `Group ${Math.floor(reading.index / 5)}`,
          spanRows: true,
          size: 100,
        },
        ...readingColumns.slice(1),
      ]}
      getRowId={(reading) => reading.id}
      initialState={{ columnPinning: { start: ["block", "label"], end: [] } }}
      rowHeight={rowHeight}
      style={{ height: 340, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Pinned readings" })
  const scroller = grid.element() as HTMLElement
  scroller.scrollLeft = 50
  const group = grid.getByRole("gridcell", { name: "Group 0" })
  await expect.element(group).toBeVisible()

  const block = grid.getByRole("gridcell", { name: "Block 0" }).element()
  const row3 = grid.getByRole("row").nth(4).element()
  const view = box(scroller)
  const underPinned = document.elementFromPoint(
    view.left + 50,
    box(row3).top + 15
  )
  expect(block.contains(underPinned)).toBe(true)
  const row0 = grid.getByRole("row").nth(1).element()
  const label = grid
    .getByRole("gridcell", { name: "Row 0", exact: true })
    .element()
  const underLabel = document.elementFromPoint(
    view.left + 150,
    box(row0).top + 15
  )
  expect(label.contains(underLabel)).toBe(true)
  expect(box(group.element()).left).toBeLessThan(view.left + 200)
  const inGroup = document.elementFromPoint(view.left + 220, box(row3).top + 15)
  expect(group.element().contains(inGroup)).toBe(true)
})

test("with measured row heights a merged cell covers its rows without stretching the first", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Measured sales"
      data={sales}
      columns={saleColumns}
      getRowId={(sale) => sale.id}
      rowHeight="auto"
      estimatedRowHeight={rowHeight}
      style={{ height: 400, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Measured sales" })
  const east = grid.getByRole("gridcell", { name: "East" })
  await expect.element(east).toHaveAttribute("aria-rowspan", "3")

  const firstRow = grid.getByRole("row", { name: /Ana/ }).element()
  const thirdRow = grid.getByRole("row", { name: /Cy/ }).element()
  await expect.poll(() => box(firstRow).height).toBeLessThan(2 * rowHeight)
  await expect.poll(() => box(east.element()).bottom).toBe(box(thirdRow).bottom)
  expect(box(east.element()).top).toBe(box(firstRow).top)
})

test("rows pinned together keep their merged cell; a pinned row doesn't merge with centre rows", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={saleColumns}
      getRowId={(sale) => sale.id}
      rowHeight={rowHeight}
      initialState={{ rowPinning: { top: ["1", "2"], bottom: [] } }}
      style={{ height: 400, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const east = grid.getByRole("gridcell", { name: "East" })
  await expect.element(east.first()).toBeVisible()
  expect(east.elements()).toHaveLength(2)
  await expect.element(east.first()).toHaveAttribute("aria-rowspan", "2")
  expect(box(east.first().element()).height).toBe(2 * rowHeight)
  await expect.element(east.nth(1)).not.toHaveAttribute("aria-rowspan")
})
