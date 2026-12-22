import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  useDataGrid,
  useDataGridVirtualizer,
  type DataGridState,
  type DataGridVirtualizer,
} from "@prt-ts/advance-data-grid/headless"
import { useRef, useState } from "react"
import { expect, test, vi } from "vitest"
import { render } from "vitest-browser-react"

interface Coordinate {
  index: number
}

const wideColumns: DataGridColumnDef<Coordinate>[] = Array.from(
  { length: 100 },
  (_, column) => ({
    id: `c${column + 1}`,
    header: `Column ${column + 1}`,
    size: 100,
    accessorFn: (row: Coordinate) => `R${row.index + 1}C${column + 1}`,
  })
)

const wideRows: Coordinate[] = Array.from({ length: 1000 }, (_, index) => ({
  index,
}))

function edges(element: Element) {
  const { left, right, top } = element.getBoundingClientRect()
  return {
    left: Math.round(left),
    right: Math.round(right),
    top: Math.round(top),
  }
}

test("pinned columns stay at the grid's edges while the middle scrolls sideways", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Pinned"
      data={wideRows}
      columns={wideColumns}
      initialState={{ columnPinning: { start: ["c1", "c2"], end: ["c100"] } }}
      style={{ height: 400, width: 800 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Pinned" })
  const scroller = grid.element() as HTMLElement
  const inner = {
    left: Math.round(
      scroller.getBoundingClientRect().left + scroller.clientLeft
    ),
    right: Math.round(
      scroller.getBoundingClientRect().left +
        scroller.clientLeft +
        scroller.clientWidth
    ),
  }

  await expect
    .element(grid.getByRole("columnheader", { name: "Column 100" }))
    .toBeVisible()
  scroller.scrollLeft = 5000
  scroller.scrollTop = 3000

  const middleCell = grid.getByRole("gridcell", { name: "R85C55", exact: true })
  await expect.element(middleCell).toBeInViewport()
  const startHeader = grid.getByRole("columnheader", {
    name: "Column 1",
    exact: true,
  })
  const endHeader = grid.getByRole("columnheader", { name: "Column 100" })
  const startCell = grid.getByRole("gridcell", { name: "R85C1", exact: true })
  const nextStartCell = grid.getByRole("gridcell", {
    name: "R85C2",
    exact: true,
  })
  const endCell = grid.getByRole("gridcell", { name: "R85C100" })

  expect(edges(startHeader.element()).left).toBe(inner.left)
  expect(edges(startCell.element()).left).toBe(inner.left)
  expect(edges(nextStartCell.element()).left).toBe(inner.left + 100)
  expect(edges(endHeader.element()).right).toBe(inner.right)
  expect(edges(endCell.element()).right).toBe(inner.right)
  expect(edges(startCell.element()).top).toBe(edges(middleCell.element()).top)
  expect(edges(endCell.element()).top).toBe(edges(middleCell.element()).top)

  expect(
    grid.getByRole("gridcell", { name: "R85C3", exact: true }).query()
  ).toBeNull()
  expect(grid.getByRole("columnheader").elements().length).toBeLessThan(20)
})

interface Order {
  id: string
  product: string
  quantity: number
  price: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3, price: 9 },
]

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
]

function headerNames(grid: ReturnType<typeof getGrid>) {
  return grid
    .getByRole("columnheader")
    .elements()
    .map((header) => [header.textContent, header.getAttribute("aria-colindex")])
}

const getGrid = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole("grid", { name: "Orders" })

test("pinning state controlled from outside moves columns into the pinned areas", async () => {
  function ControlledGrid() {
    const [columnPinning, setColumnPinning] = useState<
      DataGridState["columnPinning"]
    >({ start: [], end: ["product"] })
    return (
      <>
        <button onClick={() => setColumnPinning({ start: ["price"], end: [] })}>
          Pin price
        </button>
        <DataGrid
          aria-label="Orders"
          data={orders}
          columns={orderColumns}
          getRowId={(order) => order.id}
          state={{ columnPinning }}
          onColumnPinningChange={setColumnPinning}
          style={{ height: 200, width: 800 }}
        />
      </>
    )
  }
  const screen = await render(<ControlledGrid />)
  const grid = getGrid(screen)

  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toHaveAttribute("aria-colindex", "3")
  expect(headerNames(grid)).toEqual([
    ["Quantity", "1"],
    ["Price", "2"],
    ["Product", "3"],
  ])
  await expect
    .element(grid.getByRole("row", { name: /Red Lamp/ }))
    .toHaveTextContent("3$9.00Red Lamp")

  await screen.getByRole("button", { name: "Pin price" }).click()

  await expect
    .element(grid.getByRole("columnheader", { name: "Price" }))
    .toHaveAttribute("aria-colindex", "1")
  expect(headerNames(grid)).toEqual([
    ["Price", "1"],
    ["Product", "2"],
    ["Quantity", "3"],
  ])
  await expect
    .element(grid.getByRole("gridcell", { name: "$9.00" }))
    .toHaveAttribute("data-pinned", "start")
})

test("pinning a column through code tells the consumer the new pinning state", async () => {
  const onColumnPinningChange = vi.fn()
  function CodeGrid() {
    const grid = useDataGrid({
      data: orders,
      columns: orderColumns,
      getRowId: (order) => order.id,
      onColumnPinningChange,
    })
    return (
      <>
        <button onClick={() => grid.getColumn("quantity")?.pin("start")}>
          Pin quantity
        </button>
        <DataGridRoot
          grid={grid}
          aria-label="Orders"
          style={{ height: 200, width: 800 }}
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<CodeGrid />)

  await screen.getByRole("button", { name: "Pin quantity" }).click()

  expect(onColumnPinningChange).toHaveBeenCalledOnce()
  const [updater] = onColumnPinningChange.mock.calls[0] as [unknown]
  const next =
    typeof updater === "function"
      ? (updater as (old: object) => object)({ start: [], end: [] })
      : updater
  expect(next).toEqual({ start: ["quantity"], end: [] })
})

test("columns pinned in the initial state can be unpinned through code", async () => {
  function CodeGrid() {
    const grid = useDataGrid({
      data: orders,
      columns: orderColumns,
      getRowId: (order) => order.id,
      initialState: { columnPinning: { start: [], end: ["product"] } },
    })
    return (
      <>
        <button onClick={() => grid.resetColumnPinning(true)}>Unpin all</button>
        <DataGridRoot
          grid={grid}
          aria-label="Orders"
          style={{ height: 200, width: 800 }}
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<CodeGrid />)
  const grid = getGrid(screen)
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toHaveAttribute("aria-colindex", "3")

  await screen.getByRole("button", { name: "Unpin all" }).click()

  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toHaveAttribute("aria-colindex", "1")
  await expect
    .element(grid.getByRole("gridcell", { name: "Red Lamp" }))
    .not.toHaveAttribute("data-pinned")
})

test("moving between pinned and middle columns scrolls only the middle, never under a pinned area", async () => {
  const layoutRef: { current: DataGridVirtualizer<Coordinate> | null } = {
    current: null,
  }
  function HeadlessGrid() {
    const grid = useDataGrid({
      data: wideRows,
      columns: wideColumns,
      initialState: { columnPinning: { start: ["c1", "c2"], end: ["c100"] } },
    })
    const scrollRef = useRef<HTMLDivElement>(null)
    const layout = useDataGridVirtualizer(grid, {
      getScrollElement: () => scrollRef.current,
    })
    layoutRef.current = layout
    return (
      <div
        ref={scrollRef}
        data-testid="scroller"
        style={{ overflow: "auto", width: 800, height: 300 }}
      >
        <div style={{ width: layout.totalWidth, height: layout.totalHeight }} />
      </div>
    )
  }
  const screen = await render(<HeadlessGrid />)
  const scroller = screen.getByTestId("scroller").element() as HTMLElement
  const layout = () => layoutRef.current as DataGridVirtualizer<Coordinate>

  expect(
    layout()
      .columns.map((column) => column.id)
      .slice(0, 3)
  ).toEqual(["c1", "c2", "c3"])
  expect(layout().columns.at(-1)?.id).toBe("c100")
  expect(layout().startWidth).toBe(200)
  expect(layout().endWidth).toBe(100)

  scroller.scrollLeft = 5000
  await expect.poll(() => scroller.scrollLeft).toBe(5000)

  layout().scrollToColumn(0)
  layout().scrollToColumn(99)
  await new Promise((resolve) => requestAnimationFrame(resolve))
  expect(scroller.scrollLeft).toBe(5000)

  // c80 (index 79) spans 7900–8000; it must end at the end-pinned area's edge.
  layout().scrollToColumn(79)
  await expect.poll(() => scroller.scrollLeft).toBe(8000 - (800 - 100))

  // c10 (index 9) spans 900–1000; it must start right after the start-pinned area.
  layout().scrollToColumn(9)
  await expect.poll(() => scroller.scrollLeft).toBe(900 - 200)
})
