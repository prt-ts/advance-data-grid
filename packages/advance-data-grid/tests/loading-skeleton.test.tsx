import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  DataGridRow,
  DataGridSkeletonRow,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

const liveRegion = () =>
  page.elementLocator(
    document.querySelector(
      '[data-slot="data-grid-status"][aria-live="polite"]'
    ) ?? document.body
  )

interface Order {
  id: string
  product: string
  quantity: number
  price: number
  shipped: boolean
  status: string
}

const orders: Order[] = Array.from({ length: 50 }, (_, index) => ({
  id: `o${index + 1}`,
  product: `Product ${index + 1}`,
  quantity: index + 1,
  price: 10 + index,
  shipped: index % 2 === 0,
  status: index % 3 === 0 ? "Open" : "Closed",
}))

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Id", size: 80 },
  { accessorKey: "product", header: "Product", size: 220 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "currency", size: 120 },
  { accessorKey: "shipped", header: "Shipped", dataType: "boolean" },
  { accessorKey: "status", header: "Status", dataType: "select" },
]

function rect(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect()
  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(width),
    height: Math.round(height),
  }
}

function firstRowCells(grid: HTMLElement) {
  const row = grid.querySelector(
    '[role="rowgroup"] + [role="rowgroup"] [role="row"][aria-rowindex="2"]'
  )
  return [...(row?.querySelectorAll('[role="gridcell"]') ?? [])]
}

test("the Loading Skeleton copies the real column widths and pinning, and data replaces it without a shift", async () => {
  const props = {
    "aria-label": "Orders",
    getRowId: (order: Order) => order.id,
    columns,
    initialState: { columnPinning: { start: ["id"], end: ["status"] } },
    style: { height: 400, width: 700 },
  }
  const screen = await render(<DataGrid {...props} data={[]} loading />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement

  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toBeVisible()
  const skeletonCells = firstRowCells(element)
  expect(skeletonCells.length).toBeGreaterThan(0)
  expect(skeletonCells.every((cell) => cell.textContent === "")).toBe(true)
  expect(skeletonCells[0]?.getAttribute("data-pinned")).toBe("start")
  expect(skeletonCells.at(-1)?.getAttribute("data-pinned")).toBe("end")
  const skeletonLayout = skeletonCells.map(rect)
  const headerLayout = grid.getByRole("columnheader").elements().map(rect)
  expect(skeletonLayout.map((cell) => cell.width)).toEqual(
    headerLayout.map((header) => header.width)
  )
  expect(skeletonLayout.map((cell) => cell.left)).toEqual(
    headerLayout.map((header) => header.left)
  )

  await screen.rerender(<DataGrid {...props} data={orders} loading={false} />)
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  expect(firstRowCells(element).map(rect)).toEqual(skeletonLayout)
  expect(grid.getByRole("columnheader").elements().map(rect)).toEqual(
    headerLayout
  )
})

test("loading is announced to assistive technology and the grid is marked busy", async () => {
  const props = {
    "aria-label": "Orders",
    columns,
    style: { height: 300, width: 700 },
  }
  const screen = await render(<DataGrid {...props} data={[]} loading />)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect.element(grid).toHaveAttribute("aria-busy", "true")
  await expect.element(liveRegion()).toHaveTextContent("Loading rows")

  await screen.rerender(<DataGrid {...props} data={orders} loading={false} />)
  await expect.element(grid).not.toHaveAttribute("aria-busy")
  await expect.element(grid).toHaveAttribute("aria-rowcount", "51")
  await expect.element(liveRegion()).toHaveTextContent("")
})

test("each skeleton cell follows its column's data type and can be overridden per column", async () => {
  const typed: DataGridColumnDef<Order>[] = [
    ...columns,
    {
      accessorKey: "product",
      id: "owner",
      header: "Owner",
      skeleton: "avatar",
    },
    {
      id: "actions",
      header: "Actions",
      skeleton: ({ rowIndex }) => <span>Loading actions {rowIndex + 1}</span>,
    },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={[]}
      columns={typed}
      loading
      skeletonRowCount={3}
      style={{ height: 300, width: 1600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect.element(grid.getByText("Loading actions 3")).toBeVisible()
  expect(grid.getByText(/Loading actions/).elements()).toHaveLength(3)
  const kinds = [
    ...(grid
      .element()
      .querySelectorAll('[aria-rowindex="2"] [data-skeleton]') ?? []),
  ].map((cell) => cell.getAttribute("data-skeleton"))
  expect(kinds).toEqual([
    "text",
    "text",
    "number",
    "number",
    "checkbox",
    "badge",
    "avatar",
    "custom",
  ])
})

type MaybeLoaded = Order & { loaded: boolean }

function PartlyLoadedGrid({ data }: { data: MaybeLoaded[] }) {
  const grid = useDataGrid({
    data,
    columns: columns as DataGridColumnDef<MaybeLoaded>[],
    getRowId: (order) => order.id,
  })
  return (
    <DataGridRoot
      grid={grid}
      aria-label="Orders"
      style={{ height: 300, width: 900 }}
    >
      <DataGridHeader />
      <DataGridBody<MaybeLoaded>>
        {(row) =>
          row.original.loaded ? (
            <DataGridRow row={row} />
          ) : (
            <DataGridSkeletonRow />
          )
        }
      </DataGridBody>
    </DataGridRoot>
  )
}

test("a single skeleton row can stand in for a row that hasn't loaded", async () => {
  const data = orders
    .slice(0, 3)
    .map((order, index) => ({ ...order, loaded: index !== 1 }))
  const screen = await render(<PartlyLoadedGrid data={data} />)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect
    .element(grid.getByRole("gridcell", { name: "Product 3", exact: true }))
    .toBeVisible()
  const pending = grid
    .element()
    .querySelector('[role="row"][aria-rowindex="3"]')
  expect(pending?.getAttribute("aria-busy")).toBe("true")
  expect(pending?.textContent).toBe("")
  const loaded = grid.element().querySelector('[role="row"][aria-rowindex="2"]')
  expect(
    [...(pending?.querySelectorAll('[role="gridcell"]') ?? [])]
      .map(rect)
      .map(({ left, width, height }) => ({ left, width, height }))
  ).toEqual(
    [...(loaded?.querySelectorAll('[role="gridcell"]') ?? [])]
      .map(rect)
      .map(({ left, width, height }) => ({ left, width, height }))
  )
  await expect.element(grid).not.toHaveAttribute("aria-busy")
})

test.each([
  ["compact", 28, "8px"],
  ["comfortable", 48, "16px"],
] as const)(
  "the Loading Skeleton follows %s density",
  async (density, rowHeight, padding) => {
    const screen = await render(
      <DataGrid
        aria-label="Orders"
        data={[]}
        columns={columns}
        density={density}
        loading
        style={{ height: 300, width: 700 }}
      />
    )
    const grid = screen.getByRole("grid", { name: "Orders" })
    await expect
      .element(grid.getByRole("columnheader", { name: "Product" }))
      .toBeVisible()
    const cells = firstRowCells(grid.element() as HTMLElement)
    const skeletonRow = cells[0]?.parentElement as HTMLElement

    expect(skeletonRow.getBoundingClientRect().height).toBe(rowHeight)
    expect(getComputedStyle(cells[0] as Element).paddingInlineStart).toBe(
      padding
    )
    expect(cells[1]?.getAttribute("data-column-id")).toBe("product")
  }
)

test("the row selection column draws a checkbox skeleton", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={[]}
      columns={columns}
      enableRowSelection
      loading
      style={{ height: 300, width: 700 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toBeVisible()
  expect(
    firstRowCells(grid.element() as HTMLElement)[0]?.getAttribute(
      "data-skeleton"
    )
  ).toBe("checkbox")
})
