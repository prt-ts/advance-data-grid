import {
  DataGrid,
  DataGridBody,
  DataGridDetailRow,
  DataGridHeader,
  DataGridRoot,
  DataGridRow,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  useDataGrid,
  type DataGridState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { render, renderHook } from "vitest-browser-react"
import type { Locator } from "vitest/browser"

interface Line {
  sku: string
  product: string
  quantity: number
}

interface Order {
  id: string
  customer: string
  total: number
  lines: Line[]
}

const orders: Order[] = [
  {
    id: "o1",
    customer: "Ada",
    total: 30,
    lines: [
      { sku: "A1", product: "Lamp", quantity: 2 },
      { sku: "B2", product: "Desk", quantity: 1 },
      { sku: "C3", product: "Chair", quantity: 4 },
    ],
  },
  {
    id: "o2",
    customer: "Grace",
    total: 12,
    lines: [{ sku: "D4", product: "Pen", quantity: 9 }],
  },
  { id: "o3", customer: "Linus", total: 7, lines: [] },
]

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "customer", header: "Customer", size: 160 },
  { accessorKey: "total", header: "Total", dataType: "number", size: 100 },
]

const box = { height: 500, width: 600 }

const rect = (locator: Locator) => locator.element().getBoundingClientRect()

const lineColumns: DataGridColumnDef<Line>[] = [
  { accessorKey: "product", header: "Product", size: 140 },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 120,
  },
]

function OrderLines({ order }: { order: Order }) {
  return (
    <DataGrid
      aria-label={`Lines of ${order.customer}`}
      data={order.lines}
      columns={lineColumns}
      getRowId={(line) => line.sku}
      style={{ height: 200, width: 400 }}
    />
  )
}

const bodyText = (grid: Locator) =>
  grid
    .getByRole("row")
    .elements()
    .slice(1)
    .map((row) => row.textContent)

function nextFrames(count: number) {
  return new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1))
    step(count)
  })
}

test("expanding a row draws its Detail Row underneath and moves the next row down", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={({ row }) => (
        <p style={{ margin: 0, height: 90 }}>
          {row.original.lines.length} lines for {row.original.customer}
        </p>
      )}
      style={box}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const ada = grid.getByRole("row", { name: /Ada.*30/ })
  const grace = grid.getByRole("row", { name: /Grace.*12/ })
  await expect
    .element(ada.getByRole("button", { name: "Expand" }))
    .toBeVisible()
  const graceTop = rect(grace).top

  await ada.getByRole("button", { name: "Expand" }).click()

  const detail = grid.getByRole("gridcell", { name: "3 lines for Ada" })
  await expect.element(detail).toBeVisible()
  await expect
    .element(ada.getByRole("button", { name: "Collapse" }))
    .toBeVisible()
  expect(rect(detail).top).toBeGreaterThanOrEqual(rect(ada).bottom)
  await expect.poll(() => rect(grace).top).toBeGreaterThanOrEqual(graceTop + 90)
  await expect
    .poll(() => rect(grace).top)
    .toBeGreaterThanOrEqual(rect(detail).bottom)

  await ada.getByRole("button", { name: "Collapse" }).click()
  await expect
    .element(ada.getByRole("button", { name: "Expand" }))
    .toBeVisible()
  expect(grid.getByText("3 lines for Ada").query()).toBeNull()
  await expect.poll(() => rect(grace).top).toBe(graceTop)
})

test("only rows with a detail can expand, and open Detail Rows count as rows", async () => {
  const changes: unknown[] = []
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      getRowHasDetail={(row) => row.original.lines.length > 0}
      renderDetailRow={({ row }) => `Lines of ${row.original.customer}`}
      initialState={{ expanded: { o1: true } }}
      onExpandedChange={(updater) => changes.push(updater)}
      style={box}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const detail = grid.getByRole("row", { name: "Lines of Ada" })
  await expect.element(detail).toHaveAttribute("aria-rowindex", "3")
  await expect.element(grid).toHaveAttribute("aria-rowcount", "5")
  await expect
    .element(detail.getByRole("gridcell"))
    .toHaveAttribute("aria-colspan", "2")
  await expect
    .element(grid.getByRole("row", { name: /Grace.*12/ }))
    .toHaveAttribute("aria-rowindex", "4")
  const linus = grid.getByRole("row", { name: /Linus.*7/ })
  await expect.element(linus).toHaveAttribute("aria-rowindex", "5")
  await expect.element(linus).not.toHaveAttribute("aria-expanded")
  expect(linus.getByRole("button").query()).toBeNull()

  await grid
    .getByRole("row", { name: /Grace.*12/ })
    .getByRole("button", { name: "Expand" })
    .click()
  expect(changes).toHaveLength(1)
})

test("a nested Grid in a Detail Row keeps its own state through collapsing and scrolling", async () => {
  const many: Order[] = [
    ...orders,
    ...Array.from({ length: 300 }, (_, n) => ({
      id: `x${n}`,
      customer: `Customer ${n + 1}`,
      total: n,
      lines: [],
    })),
  ]
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={many}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={({ row }) => <OrderLines order={row.original} />}
      style={box}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const ada = grid.getByRole("row", { name: /Ada.*30/ })
  await ada.getByRole("button", { name: "Expand" }).click()
  const lines = screen.getByRole("grid", { name: "Lines of Ada" })
  await expect.element(lines.getByText("Chair")).toBeVisible()

  await lines.getByRole("button", { name: "Quantity", exact: true }).click()
  await lines.getByRole("button", { name: "Quantity", exact: true }).click()
  await expect.poll(() => bodyText(lines)).toEqual(["Chair4", "Lamp2", "Desk1"])
  expect(grid.getByRole("row", { name: /Grace.*12/ }).query()).not.toBeNull()
  await expect
    .element(grid.getByRole("columnheader", { name: "Customer" }))
    .not.toHaveAttribute("aria-sort")

  await ada.getByRole("button", { name: "Collapse" }).click()
  await expect.element(lines).not.toBeInTheDocument()
  await ada.getByRole("button", { name: "Expand" }).click()
  await expect.poll(() => bodyText(lines)).toEqual(["Chair4", "Lamp2", "Desk1"])

  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = 8_000
  await expect.element(lines).not.toBeInTheDocument()
  scroller.scrollTop = 0
  await expect.poll(() => bodyText(lines)).toEqual(["Chair4", "Lamp2", "Desk1"])
})

const manyOrders: Order[] = Array.from({ length: 5_000 }, (_, n) => ({
  id: `m${n}`,
  customer: `Customer ${n + 1}`,
  total: n,
  lines: Array.from({ length: n % 6 }, (_, i) => ({
    sku: `s${i}`,
    product: `Product ${i}`,
    quantity: i,
  })),
}))

for (const rowHeight of [36, "auto"] as const) {
  test(`scrolling up through open Detail Rows not yet measured moves the content only by the scrolled distance (rowHeight ${rowHeight})`, async () => {
    const screen = await render(
      <DataGrid
        aria-label="Many orders"
        data={manyOrders}
        columns={orderColumns}
        getRowId={(order) => order.id}
        rowHeight={rowHeight}
        initialState={{ expanded: true }}
        renderDetailRow={({ row }) => (
          <div style={{ height: 20 + row.original.lines.length * 30 }}>
            {row.original.lines.length} lines
          </div>
        )}
        style={{ height: 400, width: 400 }}
      />
    )
    const grid = screen.getByRole("grid", { name: "Many orders" })
    const scroller = grid.element() as HTMLElement
    await expect
      .element(grid.getByText("Customer 1", { exact: true }))
      .toBeVisible()

    scroller.scrollTop = 200_000
    await nextFrames(10)

    for (let step = 0; step < 10; step++) {
      const middle = scroller.getBoundingClientRect().top + 200
      const anchor = grid
        .getByRole("row")
        .elements()
        .find((row) => {
          const { top, bottom } = row.getBoundingClientRect()
          return top <= middle && bottom > middle
        }) as HTMLElement
      const before = anchor.getBoundingClientRect().top
      scroller.scrollTop -= 150
      await nextFrames(10)
      expect(anchor.isConnected).toBe(true)
      expect(anchor.getBoundingClientRect().top - before).toBeCloseTo(150, 0)
    }
  })
}

test("opening a Detail Row leaves the rows above it, and the row itself, where they were", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Many orders"
      data={manyOrders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={() => <div style={{ height: 150 }}>Lines</div>}
      style={{ height: 400, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Many orders" })
  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = 50_000
  await nextFrames(5)
  const visibleTop = scroller.getBoundingClientRect().top + 40
  const rows = grid
    .getByRole("row")
    .elements()
    .filter((row) => row.getBoundingClientRect().top >= visibleTop)
  const above = rows[1] as HTMLElement
  const target = rows[3] as HTMLElement
  const aboveTop = above.getBoundingClientRect().top
  const targetTop = target.getBoundingClientRect().top

  ;(target.querySelector("button") as HTMLElement).click()
  await expect.element(grid.getByText("Lines")).toBeVisible()
  await nextFrames(5)

  expect(above.getBoundingClientRect().top).toBe(aboveTop)
  expect(target.getBoundingClientRect().top).toBe(targetTop)
  expect(scroller.scrollTop).toBe(50_000)
})

test("rows closed while scrolled away take back their own height", async () => {
  function ControlledOrders() {
    const [expanded, setExpanded] = useState<DataGridState["expanded"]>(true)
    return (
      <>
        <button onClick={() => setExpanded({})}>Close all</button>
        <DataGrid
          aria-label="Many orders"
          data={manyOrders}
          columns={orderColumns}
          getRowId={(order) => order.id}
          state={{ expanded }}
          onExpandedChange={setExpanded}
          renderDetailRow={() => <div style={{ height: 120 }}>Lines</div>}
          style={{ height: 400, width: 400 }}
        />
      </>
    )
  }
  const screen = await render(<ControlledOrders />)
  const grid = screen.getByRole("grid", { name: "Many orders" })
  const scroller = grid.element() as HTMLElement
  await expect.element(grid.getByText("Lines").first()).toBeVisible()
  await nextFrames(5)

  scroller.scrollTop = 100_000
  await nextFrames(5)
  await screen.getByRole("button", { name: "Close all" }).click()
  await expect.element(grid.getByText("Lines").first()).not.toBeInTheDocument()
  await nextFrames(5)

  expect(scroller.scrollHeight).toBe(40 + manyOrders.length * 36)
  scroller.scrollTop = 0
  await nextFrames(5)
  const first = grid.getByRole("row", { name: /Customer 1\b/ })
  const second = grid.getByRole("row", { name: /Customer 2\b/ })
  await expect.element(second).toBeVisible()
  expect(rect(second).top).toBe(rect(first).bottom)
})

test("a Detail Row spans the visible width and stays in view while the grid scrolls sideways", async () => {
  const wide: DataGridColumnDef<Order>[] = Array.from(
    { length: 10 },
    (_, i) => ({
      id: `c${i}`,
      accessorFn: (order) => `${order.customer} ${i}`,
      header: `Column ${i}`,
      size: 200,
    })
  )
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={wide}
      getRowId={(order) => order.id}
      initialState={{ expanded: { o1: true } }}
      renderDetailRow={() => "Lines"}
      style={{ ...box, borderWidth: 0 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const scroller = grid.element() as HTMLElement
  const detail = grid.getByRole("gridcell", { name: "Lines" })
  await expect.element(detail).toBeVisible()
  await expect.poll(() => rect(detail).width).toBe(scroller.clientWidth)

  scroller.scrollLeft = 1_000
  await nextFrames(3)

  expect(rect(detail).left).toBe(rect(grid).left)
  expect(rect(detail).width).toBe(scroller.clientWidth)
})

test("building blocks draw Detail Rows through the Body's detail slot", async () => {
  function OrdersGrid() {
    const grid = useDataGrid({
      data: orders,
      columns: orderColumns,
      getRowId: (order) => order.id,
      initialState: { expanded: { o2: true } },
      renderDetailRow: ({ row }) => `Lines of ${row.original.customer}`,
    })
    return (
      <DataGridRoot grid={grid} aria-label="Orders" style={box}>
        <DataGridHeader />
        <DataGridBody<Order>
          detailRow={(row) => (
            <DataGridDetailRow row={row} data-testid="custom-detail">
              {row.original.lines.map((line) => line.product).join(", ")}
            </DataGridDetailRow>
          )}
        >
          {(row) => (
            <DataGridRow row={row} data-customer={row.original.customer} />
          )}
        </DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(<OrdersGrid />)
  const detail = screen.getByTestId("custom-detail")
  await expect.element(detail).toHaveTextContent("Pen")
  await expect.element(detail).toHaveAttribute("role", "row")
  const grace = screen.getByRole("row", { name: /Grace.*12/ })
  await expect.element(grace).toHaveAttribute("data-customer", "Grace")
  expect(rect(detail).top).toBeGreaterThanOrEqual(rect(grace).bottom)
})

test("the headless grid says which rows have a Detail Row and which are open", async () => {
  const { result, act } = await renderHook(() =>
    useDataGrid({
      data: orders,
      columns: orderColumns,
      getRowId: (order) => order.id,
      renderDetailRow: () => null,
      getRowHasDetail: (row) => row.original.lines.length > 0,
      detailToggleColumnId: "total",
    })
  )
  const grid = result.current
  const [ada, , linus] = grid.getRowModel().rows
  expect(grid.getHasDetailRows()).toBe(true)
  expect(ada!.getHasDetailRow()).toBe(true)
  expect(ada!.getCanExpand()).toBe(true)
  expect(linus!.getHasDetailRow()).toBe(false)
  expect(linus!.getCanExpand()).toBe(false)
  expect(
    ada!.getAllCells().map((cell) => cell.getIsDetailToggleCell())
  ).toEqual([false, true])

  act(() => ada!.toggleExpanded())

  expect(grid.getRowModel().rows[0]!.getIsDetailRowOpen()).toBe(true)
  expect(grid.getRowModel().rows).toHaveLength(3)
})

test("pinned rows have no Detail Row", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={() => "Lines"}
      initialState={{ rowPinning: { top: ["o1"], bottom: [] } }}
      style={box}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const grace = grid.getByRole("row", { name: /Grace.*12/ })
  await expect
    .element(grace.getByRole("button", { name: "Expand" }))
    .toBeVisible()
  expect(
    grid
      .getByRole("row", { name: /Ada.*30/ })
      .getByRole("button")
      .query()
  ).toBeNull()
})

test("with drag handles and checkboxes the expand button sits in the first data column", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={({ row }) => <p>Lines of {row.original.id}</p>}
      enableRowDragging
      enableRowSelection
      style={box}
    />
  )
  const button = screen.getByRole("button", { name: "Expand" }).first()
  expect(
    button
      .element()
      .closest('[role="gridcell"]')
      ?.getAttribute("data-column-id")
  ).toBe("customer")
  const handle = document.querySelector(
    '[data-slot="data-grid-row-drag-handle"]'
  )!
  expect(handle.getBoundingClientRect().width).toBeGreaterThan(10)
})

test("group rows have no Detail Row; the rows in them do", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={({ row }) => <p>Lines of {row.original.id}</p>}
      initialState={{ grouping: ["customer"] }}
      style={box}
    />
  )
  await screen.getByRole("button", { name: "Expand" }).first().click()
  expect(screen.getByText(/^Lines of/).query()).toBeNull()
  const leaf = screen.getByRole("row", { name: /30/ }).last()
  await leaf.getByRole("button", { name: "Expand" }).click()
  await expect.element(screen.getByText("Lines of o1")).toBeVisible()
})

test("open Detail Rows stay open when the data is replaced", async () => {
  const grid = (data: Order[]) => (
    <DataGrid
      aria-label="Orders"
      data={data}
      columns={orderColumns}
      getRowId={(order) => order.id}
      renderDetailRow={({ row }) => <p>Lines of {row.original.id}</p>}
      style={box}
    />
  )
  const screen = await render(grid(orders))
  await screen.getByRole("button", { name: "Expand" }).first().click()
  await expect.element(screen.getByText("Lines of o1")).toBeVisible()
  await screen.rerender(grid([...orders].reverse()))
  await expect
    .poll(() => screen.getByRole("gridcell").first().element().textContent)
    .toBe("Linus")
  await expect.element(screen.getByText("Lines of o1")).toBeVisible()
})
