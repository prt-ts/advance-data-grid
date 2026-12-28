import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  useDataGrid,
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  colour: string
  stock: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", colour: "Red", stock: 3 },
  { id: "p2", name: "Chair", colour: "Blue", stock: 12 },
  { id: "p3", name: "Desk", colour: "Oak", stock: 5 },
]

const productColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "colour", header: "Colour" },
  { accessorKey: "stock", header: "Stock", dataType: "number" },
]

async function renderProducts() {
  return render(
    <>
      <button type="button">Before</button>
      <DataGrid
        aria-label="Products"
        data={products}
        columns={productColumns}
        getRowId={(product) => product.id}
        style={{ height: 300, width: 600 }}
      />
      <button type="button">After</button>
    </>
  )
}

const tabStops = (grid: Element) =>
  [grid, ...grid.querySelectorAll("[tabindex]")].filter(
    (element) => (element as HTMLElement).tabIndex >= 0
  )

// Fully inside the grid's scroll view and not under its sticky header.
async function expectInView(cell: Locator, grid: Locator) {
  await expect
    .poll(() => {
      const view = grid.element().getBoundingClientRect()
      const header = grid
        .getByRole("row")
        .first()
        .element()
        .getBoundingClientRect()
      const rect = cell.element().getBoundingClientRect()
      const scroller = grid.element() as HTMLElement
      return (
        rect.top >= header.bottom - 0.5 &&
        rect.left >= view.left &&
        rect.bottom <=
          view.top + scroller.clientTop + scroller.clientHeight + 0.5 &&
        rect.right <=
          view.left + scroller.clientLeft + scroller.clientWidth + 0.5
      )
    })
    .toBe(true)
}

test("Tab goes straight to the first header, then past the grid, and comes back to the cell used last", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  const header = grid.getByRole("columnheader", { name: "Name" })
  const before = screen.getByRole("button", { name: "Before" })
  const after = screen.getByRole("button", { name: "After" })
  await expect.element(cell("Lamp")).toBeVisible()
  expect(tabStops(grid.element())).toEqual([grid.element()])

  before.element().focus()
  await userEvent.tab()
  await expect.element(header).toHaveFocus()
  await userEvent.tab()
  await expect.element(after).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(header).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(before).toHaveFocus()

  await cell("Blue").click()
  await userEvent.tab()
  await expect.element(after).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(cell("Blue")).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(before).toHaveFocus()
  await userEvent.tab()
  await expect.element(cell("Blue")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("12")).toHaveFocus()
})

test("Tab reaches the headers of a grid without rows", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Empty"
      data={[] as Product[]}
      columns={productColumns}
      style={{ height: 300, width: 600 }}
    />
  )
  await userEvent.tab()
  await expect
    .element(screen.getByRole("columnheader", { name: "Name" }))
    .toHaveFocus()
})

test("arrow keys move focus one cell and stop at the grid's edges", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  await cell("Lamp").click()
  await expect.element(cell("Lamp")).toHaveFocus()

  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("Red")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}")
  await expect.element(cell("Oak")).toHaveFocus()
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
  await expect.element(cell("Desk")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(cell("Chair")).toHaveFocus()

  expect(tabStops(grid.element())).toEqual([grid.element()])
})

interface Coordinate {
  n: number
}

const manyRows: Coordinate[] = Array.from({ length: 100_000 }, (_, n) => ({
  n,
}))
const manyColumns: DataGridColumnDef<Coordinate>[] = Array.from(
  { length: 100 },
  (_, c) => ({
    id: `c${c}`,
    header: `Column ${c + 1}`,
    size: 120,
    accessorFn: (row: Coordinate) => `R${row.n + 1}C${c + 1}`,
  })
)

async function renderLargeGrid() {
  const screen = await render(
    <>
      <button type="button">Before</button>
      <DataGrid
        aria-label="Large"
        data={manyRows}
        columns={manyColumns}
        rowHeight={36}
        headerHeight={40}
        style={{ height: 404, width: 800 }}
      />
    </>
  )
  const grid = screen.getByRole("grid", { name: "Large" })
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
  await cell("R1C1").click()
  return { screen, grid, cell, scroller: grid.element() as HTMLElement }
}

test("Ctrl+End and Ctrl+Home scroll to the last and first cell and focus them", async () => {
  const { grid, cell } = await renderLargeGrid()

  await userEvent.keyboard("{Control>}{End}{/Control}")
  await expect.element(cell("R100000C100")).toHaveFocus()
  await expectInView(cell("R100000C100"), grid)
  expect(cell("R1C1").query()).toBeNull()
  await expect
    .element(grid.getByRole("row", { name: /R100000C100/ }))
    .toHaveAttribute("aria-rowindex", "100001")

  await userEvent.keyboard("{Control>}{Home}{/Control}")
  await expect.element(cell("R1C1")).toHaveFocus()
  await expectInView(cell("R1C1"), grid)
})

test("Home and End move to the ends of the row, scrolling sideways", async () => {
  const { grid, cell } = await renderLargeGrid()
  await userEvent.keyboard("{ArrowDown}{End}")
  await expect.element(cell("R2C100")).toHaveFocus()
  await expectInView(cell("R2C100"), grid)
  await userEvent.keyboard("{Home}")
  await expect.element(cell("R2C1")).toHaveFocus()
  await expectInView(cell("R2C1"), grid)
})

test("Page Down and Page Up move by one page of rows and keep the cell in view", async () => {
  const { grid, cell } = await renderLargeGrid()
  // 404px tall grid, 40px header, 36px rows: 10 full rows a page.
  await userEvent.keyboard("{PageDown}")
  await expect.element(cell("R11C1")).toHaveFocus()
  await userEvent.keyboard("{PageDown}{PageDown}")
  await expect.element(cell("R31C1")).toHaveFocus()
  await expectInView(cell("R31C1"), grid)
  await userEvent.keyboard("{PageUp}")
  await expect.element(cell("R21C1")).toHaveFocus()
  await expectInView(cell("R21C1"), grid)
})

test("moving down past the page scrolls the next row in under the header", async () => {
  const { grid, cell } = await renderLargeGrid()
  for (let i = 0; i < 12; i++) await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("R13C1")).toHaveFocus()
  await expectInView(cell("R13C1"), grid)

  for (let i = 0; i < 12; i++) await userEvent.keyboard("{ArrowUp}")
  await expect.element(cell("R1C1")).toHaveFocus()
  await expectInView(cell("R1C1"), grid)
})

test("focus returns to the same cell after scrolling away and back", async () => {
  const { screen, grid, cell, scroller } = await renderLargeGrid()
  await userEvent.keyboard("{ArrowDown}{ArrowRight}")
  await expect.element(cell("R2C2")).toHaveFocus()

  scroller.scrollTop = 200_000
  await expect.element(cell("R2C2")).not.toBeInTheDocument()
  await expect.element(grid).toHaveFocus()
  expect(tabStops(scroller)).toEqual([scroller])

  scroller.scrollTop = 0
  await expect.element(cell("R2C2")).toHaveFocus()

  scroller.scrollTop = 200_000
  await expect.element(cell("R2C2")).not.toBeInTheDocument()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("R3C2")).toHaveFocus()
  await expectInView(cell("R3C2"), grid)

  scroller.scrollTop = 200_000
  await expect.element(cell("R3C2")).not.toBeInTheDocument()
  screen.getByRole("button", { name: "Before" }).element().focus()
  await userEvent.tab()
  await expect.element(cell("R3C2")).toHaveFocus()
  await expectInView(cell("R3C2"), grid)
})

type Line = string[]

const sheet: Line[] = [
  ["1", "", "", "4", "5"],
  ["", "x", "x", "x", "x"],
  ["", "x", "x", "x", "x"],
  ["4", "x", "x", "x", "x"],
  ["5", "x", "x", "x", "x"],
  ["", "x", "x", "x", "x"],
]
const sheetColumns: DataGridColumnDef<Line>[] = ["A", "B", "C", "D", "E"].map(
  (letter, index) => ({
    id: letter,
    header: letter,
    accessorFn: (line: Line) => line[index],
  })
)

const focusedAddress = () => {
  const cell = document.activeElement
  const row = cell?.closest('[role="row"]')
  if (!cell || !row) return undefined
  const column = sheetColumns[Number(cell.getAttribute("aria-colindex")) - 1]
  return `${column?.id}${Number(row.getAttribute("aria-rowindex")) - 1}`
}

test("Ctrl+arrows jump across filled and empty cells like Excel", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sheet"
      data={sheet}
      columns={sheetColumns}
      style={{ height: 400, width: 800 }}
    />
  )
  await screen.getByRole("gridcell", { name: "1", exact: true }).click()
  expect(focusedAddress()).toBe("A1")

  const press = async (key: string) => {
    await userEvent.keyboard(`{Control>}{${key}}{/Control}`)
    return focusedAddress()
  }
  expect(await press("ArrowRight")).toBe("D1")
  expect(await press("ArrowRight")).toBe("E1")
  expect(await press("ArrowRight")).toBe("E1")
  expect(await press("ArrowLeft")).toBe("D1")
  expect(await press("ArrowLeft")).toBe("A1")

  expect(await press("ArrowDown")).toBe("A4")
  expect(await press("ArrowDown")).toBe("A5")
  expect(await press("ArrowDown")).toBe("A6")
  expect(await press("ArrowUp")).toBe("A5")
  expect(await press("ArrowUp")).toBe("A4")
  expect(await press("ArrowUp")).toBe("A1")
})

const cellAt = (rowId: string, columnId: string) => ({
  anchorRowId: rowId,
  anchorColumnId: columnId,
  focusRowId: rowId,
  focusColumnId: columnId,
})

test("the Focused Cell can be controlled from outside and reported back", async () => {
  function ControlledGrid() {
    const [cellSelection, setCellSelection] = useState<
      DataGridState["cellSelection"]
    >([cellAt("p2", "colour")])
    const focused = cellSelection.at(-1)
    return (
      <>
        <output aria-label="Focused">
          {focused ? `${focused.anchorRowId}/${focused.anchorColumnId}` : ""}
        </output>
        <button
          type="button"
          onClick={() => setCellSelection([cellAt("p1", "stock")])}
        >
          Go to Lamp stock
        </button>
        <DataGrid
          aria-label="Products"
          data={products}
          columns={productColumns}
          getRowId={(product) => product.id}
          state={{ cellSelection }}
          onCellSelectionChange={setCellSelection}
          style={{ height: 300, width: 600 }}
        />
      </>
    )
  }
  const screen = await render(<ControlledGrid />)
  const grid = screen.getByRole("grid", { name: "Products" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  await expect.element(cell("Blue")).toHaveAttribute("data-tab-stop")

  screen.getByRole("button", { name: "Go to Lamp stock" }).element().focus()
  await userEvent.tab()
  await expect.element(cell("Blue")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("Oak")).toHaveFocus()
  await expect
    .element(screen.getByRole("status", { name: "Focused" }))
    .toHaveTextContent("p3/colour")

  await screen.getByRole("button", { name: "Go to Lamp stock" }).click()
  await expect.element(cell("3")).toHaveAttribute("data-tab-stop")
  expect(tabStops(grid.element())).toEqual([grid.element()])
})

test("a layout built from the building blocks navigates the same way", async () => {
  function BlocksGrid() {
    const grid = useDataGrid({
      data: products,
      columns: productColumns,
      getRowId: (product) => product.id,
    })
    return (
      <DataGridRoot
        grid={grid}
        aria-label="Products"
        style={{ height: 300, width: 600 }}
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  const screen = await render(<BlocksGrid />)
  const grid = screen.getByRole("grid", { name: "Products" })
  await grid.getByRole("gridcell", { name: "Lamp" }).click()
  await userEvent.keyboard("{Control>}{End}{/Control}")
  await expect.element(grid.getByRole("gridcell", { name: "5" })).toHaveFocus()
})

test("Arrow Up from the first row reaches the headers, where Enter sorts and Ctrl/Cmd+Enter adds a sort", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  const header = (name: string) => grid.getByRole("columnheader", { name })
  await cell("Lamp").click()

  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("Name")).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await expect.element(header("Name")).toHaveAttribute("aria-sort", "ascending")

  await userEvent.keyboard("{ArrowRight}")
  await expect.element(header("Colour")).toHaveFocus()
  await userEvent.keyboard("{ControlOrMeta>}{Enter}{/ControlOrMeta}")
  await expect
    .element(header("Colour"))
    .toHaveAttribute("aria-sort", "ascending")
  await expect.element(header("Name")).toHaveAttribute("aria-sort", "ascending")
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("Blue")).toHaveFocus()
  expect(tabStops(grid.element())).toEqual([grid.element()])
})

test("a focused header picks up its column with Space to move it", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })
  await grid.getByRole("gridcell", { name: "Lamp" }).click()

  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowRight}")
  await userEvent.keyboard("{ }")
  await expect
    .element(grid.getByRole("columnheader").first())
    .toHaveTextContent("Colour")
  await expect
    .element(grid.getByRole("columnheader", { name: "Name" }))
    .toHaveFocus()
})

test("focus crosses between pinned and scrolling columns", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Pinned"
      data={manyRows}
      columns={manyColumns}
      initialState={{ columnPinning: { start: ["c0"], end: [] } }}
      style={{ height: 400, width: 800 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Pinned" })
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
  await cell("R1C1").click()

  await userEvent.keyboard("{End}")
  await expect.element(cell("R1C100")).toHaveFocus()
  await userEvent.keyboard("{Home}")
  await expect.element(cell("R1C1")).toHaveFocus()
  expect((grid.element() as HTMLElement).scrollLeft).toBeGreaterThan(0)

  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("R1C2")).toHaveFocus()
  await expectInView(cell("R1C2"), grid)
  const pinned = cell("R1C1").element().getBoundingClientRect()
  expect(
    cell("R1C2").element().getBoundingClientRect().left
  ).toBeGreaterThanOrEqual(pinned.right - 0.5)
})

interface FileNode {
  id: string
  name: string
  size: number
  children?: FileNode[]
}

const files: FileNode[] = [
  {
    id: "docs",
    name: "Documents",
    size: 30,
    children: [{ id: "notes", name: "notes.md", size: 10 }],
  },
  { id: "readme", name: "README", size: 1 },
]

test("in Tree Data, Right expands and Left collapses the focused row", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Files"
      data={files}
      columns={[
        { accessorKey: "name", header: "Name" },
        { accessorKey: "size", header: "Size", dataType: "number" },
      ]}
      getRowId={(file) => file.id}
      getSubRows={(file) => file.children}
      style={{ height: 300, width: 600 }}
    />
  )
  const tree = screen.getByRole("treegrid", { name: "Files" })
  const documents = tree.getByRole("row", { name: /Documents/ })
  const name = tree.getByRole("gridcell", { name: /Documents/ })
  await expect.element(name).toHaveAttribute("data-tab-stop")
  expect(tabStops(tree.element())).toEqual([tree.element()])

  name.element().focus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(documents).toHaveAttribute("aria-expanded", "true")
  await expect.element(name).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(tree.getByRole("gridcell", { name: "30" })).toHaveFocus()
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
  await expect.element(documents).toHaveAttribute("aria-expanded", "false")
  await expect.element(name).toHaveFocus()

  // Alt moves past the cell and leaves the row as it is
  await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}")
  await expect.element(name).not.toHaveFocus()
  await expect.element(documents).toHaveAttribute("aria-expanded", "false")
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(name).toHaveFocus()

  await documents.getByRole("button", { name: "Expand" }).click()
  await expect.element(documents).toHaveAttribute("aria-expanded", "true")
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(tree.getByRole("gridcell", { name: /notes\.md/ }))
    .toHaveFocus()
})

test("Space on a focused selection cell or header ticks its checkbox", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      enableRowSelection
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })
  const lamp = grid.getByRole("row", { name: /Lamp/ })
  await grid.getByRole("gridcell", { name: "Lamp" }).click()
  expect(tabStops(grid.element())).toHaveLength(1)

  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(lamp.getByRole("gridcell").first()).toHaveFocus()
  await userEvent.keyboard("{ }")
  await expect.element(lamp).toHaveAttribute("aria-selected", "true")
  await expect
    .element(lamp.getByRole("checkbox", { name: "Select row" }))
    .toBeChecked()

  await userEvent.keyboard("{ArrowUp}{ }")
  await expect
    .element(grid.getByRole("checkbox", { name: "Select all rows" }))
    .toBeChecked()
  await expect
    .element(grid.getByRole("row", { name: /Desk/ }))
    .toHaveAttribute("aria-selected", "true")
})

// Every element a Tab press could land on, whether or not it sets tabindex.
const focusables = (grid: Element) =>
  [
    grid,
    ...grid.querySelectorAll("[tabindex], button, input, select, a[href]"),
  ].filter((element) => (element as HTMLElement).tabIndex >= 0)

test("the header filter button stays out of the tab order and Alt+ArrowDown opens it", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })
  const header = grid.getByRole("columnheader", { name: "Colour" })
  await expect
    .element(grid.getByRole("button", { name: "Filter Colour", exact: true }))
    .toBeInTheDocument()
  await grid.getByRole("gridcell", { name: "Lamp" }).click()
  expect(focusables(grid.element())).toEqual([grid.element()])

  await userEvent.keyboard("{ArrowUp}{ArrowRight}")
  await expect.element(header).toHaveFocus()
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
  const dialog = page.getByRole("dialog", { name: "Filter Colour" })
  await expect.element(dialog).toBeVisible()
  await dialog.getByRole("textbox", { name: "Value" }).fill("o")
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(header).not.toHaveFocus()

  await userEvent.keyboard("{Escape}")
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(header).toHaveFocus()
  await expect.element(header).toHaveAttribute("data-filtered", "true")
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(grid.getByRole("gridcell", { name: "Oak" }))
    .toHaveFocus()
})

test("focus moves through top pinned, scrolling and bottom pinned rows in display order", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Pinned rows"
      data={manyRows}
      columns={manyColumns.slice(0, 3)}
      getRowId={(row) => `r${row.n + 1}`}
      initialState={{ rowPinning: { top: ["r5"], bottom: ["r900"] } }}
      rowHeight={36}
      headerHeight={40}
      style={{ height: 400, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Pinned rows" })
  const scroller = grid.element() as HTMLElement
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
  const header = grid.getByRole("columnheader", { name: "Column 1" })

  // The first row on screen is the pinned R5, so it holds the tab stop.
  await expect.element(cell("R5C1")).toHaveAttribute("data-tab-stop")
  await cell("R5C1").click()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("R5C1")).toHaveFocus()

  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("R1C1")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}")
  // R5 is pinned, so it is skipped among the scrolling rows.
  await expect.element(cell("R6C1")).toHaveFocus()

  await userEvent.keyboard("{ControlOrMeta>}{End}{/ControlOrMeta}")
  await expect.element(cell("R900C3")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(cell("R100000C3")).toHaveFocus()
  await expectInView(cell("R100000C3"), grid)
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("R900C3")).toHaveFocus()

  // A focused pinned row stays rendered while the scrolling rows move away.
  const scrolled = scroller.scrollTop
  scroller.scrollTop = 0
  await expect.poll(() => scroller.scrollTop).toBe(0)
  expect(scrolled).toBeGreaterThan(0)
  await expect.element(cell("R900C3")).toHaveFocus()
  expect(tabStops(scroller)).toEqual([grid.element()])
  await userEvent.keyboard("{ControlOrMeta>}{Home}{/ControlOrMeta}")
  await expect.element(cell("R5C1")).toHaveFocus()
})

interface Sale {
  id: string
  region: string
  rep: string
  amount: number
  isTotal?: boolean
}

const sales: Sale[] = [
  { id: "1", region: "East", rep: "Ana", amount: 10 },
  { id: "2", region: "East", rep: "Ben", amount: 20 },
  { id: "3", region: "East", rep: "Cy", amount: 30 },
  { id: "4", region: "West", rep: "Dee", amount: 40 },
  { id: "5", region: "Total", rep: "-", amount: 100, isTotal: true },
]

const saleColumns: DataGridColumnDef<Sale>[] = [
  {
    accessorKey: "region",
    header: "Region",
    spanRows: true,
    spanColumns: ({ row }) => (row.original.isTotal ? 2 : 1),
  },
  { accessorKey: "rep", header: "Rep" },
  { accessorKey: "amount", header: "Amount", dataType: "number" },
]

test("a merged cell is one stop: arrows land on it and leave from its far edge", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={saleColumns}
      getRowId={(sale) => sale.id}
      style={{ height: 400, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })

  await cell("Cy").click()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(cell("East")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("West")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(cell("East")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("Ana")).toHaveFocus()

  // Region spans Rep in the total row: Right skips the covered Rep cell.
  await cell("Dee").click()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell("Total")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("100")).toHaveFocus()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(cell("Total")).toHaveFocus()
})

test("in a right-to-left grid ArrowLeft and ArrowRight follow the screen", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      direction="rtl"
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  await cell("Lamp").click()

  // Name is the start column, drawn on the right; Colour is to its left.
  expect(cell("Red").element().getBoundingClientRect().left).toBeLessThan(
    cell("Lamp").element().getBoundingClientRect().left
  )
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(cell("Red")).toHaveFocus()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(cell("3")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("Red")).toHaveFocus()

  await userEvent.keyboard("{ArrowUp}")
  await expect
    .element(grid.getByRole("columnheader", { name: "Colour" }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect
    .element(grid.getByRole("columnheader", { name: "Name" }))
    .toHaveFocus()
})

interface Order {
  id: string
  customer: string
  lines: Product[]
}

const orders: Order[] = [
  { id: "o1", customer: "Ada", lines: products },
  { id: "o2", customer: "Grace", lines: products.slice(0, 1) },
]

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "customer", header: "Customer", size: 200 },
  {
    id: "count",
    accessorFn: (order) => order.lines.length,
    header: "Lines",
    dataType: "number",
  },
]

test("opening a Detail Row goes into it, Tab stays there, and Escape comes back to the row", async () => {
  const screen = await render(
    <>
      <button>Before</button>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={orderColumns}
        getRowId={(order) => order.id}
        renderDetailRow={({ row }) =>
          row.original.id === orders[0]!.id ? (
            <>
              <button>First</button>
              <DataGrid
                aria-label="Lines"
                data={row.original.lines}
                columns={productColumns}
                getRowId={(product) => product.id}
                style={{ height: 150, width: 500 }}
              />
            </>
          ) : (
            "Nothing to use here"
          )
        }
        style={{ height: 500, width: 600 }}
      />
      <button>After</button>
    </>
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const cell = (name: RegExp) => grid.getByRole("gridcell", { name }).first()
  const button = (name: string) => screen.getByRole("button", { name })
  const lines = screen.getByRole("grid", { name: "Lines" })
  const linesHeader = lines.getByRole("columnheader", { name: "Name" })

  await cell(/Ada/).click()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(button("First")).toHaveFocus()
  await userEvent.tab()
  await expect.element(linesHeader).toHaveFocus()
  await userEvent.tab()
  await expect.element(button("First")).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(linesHeader).toHaveFocus()
  await userEvent.keyboard("{Escape}")
  await expect.element(cell(/Ada/)).toHaveFocus()

  // Right goes in again, and Tab from a cell goes past the open Detail Row
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(button("First")).toHaveFocus()
  await userEvent.keyboard("{Escape}")
  await userEvent.tab()
  await expect.element(button("After")).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(cell(/Ada/)).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(button("Before")).toHaveFocus()

  await userEvent.tab()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(lines).not.toBeInTheDocument()
  await expect.element(cell(/Ada/)).toHaveFocus()

  // a Detail Row with nothing to use leaves focus on the cell
  await userEvent.keyboard("{ArrowDown}{ArrowRight}")
  await expect.element(screen.getByText("Nothing to use here")).toBeVisible()
  await expect.element(cell(/Grace/)).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell(/Grace/)).not.toHaveFocus()
})

test("navigation skips Detail Rows and leaves keys in a nested Grid to it", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={({ row }) => (
        <DataGrid
          aria-label={`Lines of ${row.original.customer}`}
          data={row.original.lines}
          columns={productColumns}
          getRowId={(product) => product.id}
          style={{ height: 200, width: 500 }}
        />
      )}
      style={{ height: 500, width: 600 }}
    />
  )
  const ordersGrid = screen.getByRole("grid", { name: "Orders" })
  const nested = screen.getByRole("grid", { name: "Lines of Ada" })
  const outerCell = (name: RegExp) =>
    ordersGrid.getByRole("gridcell", { name }).first()

  await outerCell(/Ada/).click()
  await expect.element(outerCell(/Ada/)).toHaveFocus()
  // Space on the expander cell opens its Detail Row.
  await userEvent.keyboard(" ")
  await expect.element(nested).toBeVisible()
  await expect
    .element(nested.getByRole("columnheader", { name: "Name" }))
    .toHaveFocus()
  await userEvent.keyboard("{Escape}")
  await expect.element(outerCell(/Ada/)).toHaveFocus()

  // Down goes straight to the next order, over the Detail Row.
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(outerCell(/Grace/)).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(outerCell(/Ada/)).toHaveFocus()

  // Inside the nested Grid its own focus moves; the outer Focused Cell stays.
  const inner = (name: string) => nested.getByRole("gridcell", { name })
  await inner("Lamp").click()
  await expect.element(inner("Lamp")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{ArrowRight}")
  await expect.element(inner("Blue")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}{ArrowUp}")
  await expect
    .element(nested.getByRole("columnheader", { name: "Colour" }))
    .toHaveFocus()
  await expect.element(outerCell(/Ada/)).toHaveAttribute("data-tab-stop")

  // Back in the outer grid, Left collapses the expander cell's row.
  await outerCell(/Ada/).click()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(nested).not.toBeInTheDocument()
})
