import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
  type DataGridRowsRequest,
  type DataGridRowsResult,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  region: string
  product: string
  quantity: number
}

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "region", header: "Region", size: 140 },
  { accessorKey: "product", header: "Product", size: 120 },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    aggregationFn: "sum",
    size: 100,
  },
]

type Request = Omit<DataGridRowsRequest, "signal">

// A server that answers group levels from fixed tables, so Aggregations can't be computed by the grid.
function groupServer(answer: (request: Request) => DataGridRowsResult<Order>) {
  const requests: Request[] = []
  const dataSource: DataGridDataSource<Order> = {
    getRows: async (request) => {
      const { signal: _signal, ...rest } = request
      requests.push(rest)
      return answer(rest)
    },
  }
  return { dataSource, requests }
}

const group = (region: string, quantity: number) =>
  ({ region, quantity }) as Order

const rowWith = (grid: HTMLElement, text: string) =>
  [
    ...grid.querySelectorAll<HTMLElement>(
      '[data-slot="data-grid-body"] [role="row"]'
    ),
  ].find((row) => row.textContent?.includes(text))

test("a grouped server grid asks for the top-level Group Rows and shows the Aggregations the server sent", async () => {
  const { dataSource, requests } = groupServer(() => ({
    rows: [group("North", 999), group("South", 5)],
    rowCount: 2,
    childCounts: [3, 1],
  }))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      initialState={{ grouping: ["region"] }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  const element = grid.element() as HTMLElement

  await expect
    .element(grid.getByRole("gridcell", { name: "Expand North (3)" }))
    .toBeVisible()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "3")
  const north = rowWith(element, "North")!
  expect(north.getAttribute("aria-level")).toBe("1")
  expect(north.getAttribute("aria-expanded")).toBe("false")
  expect(north.querySelector('[data-column-id="quantity"]')?.textContent).toBe(
    "999"
  )
  expect(rowWith(element, "South")?.textContent).toContain("South (1)")
  expect(requests).toEqual([
    {
      startRow: 0,
      endRow: 100,
      sorting: [],
      columnFilters: [],
      quickSearch: "",
      advancedFilter: null,
      grouping: ["region"],
      groupKeys: [],
      aggregations: { quantity: "sum" },
    },
  ])
})

const northOrders: Order[] = [
  { id: "o1", region: "North", product: "Lamp", quantity: 4 },
  { id: "o2", region: "North", product: "Desk", quantity: 7 },
  { id: "o3", region: "North", product: "Lamp", quantity: 1 },
]

// Answers each request only when the test releases it.
function gatedServer(answer: (request: Request) => DataGridRowsResult<Order>) {
  const pending: { request: Request; release: () => void }[] = []
  const dataSource: DataGridDataSource<Order> = {
    getRows: (request) => {
      const { signal: _signal, ...rest } = request
      return new Promise((resolve) => {
        pending.push({ request: rest, release: () => resolve(answer(rest)) })
      })
    },
  }
  return { dataSource, pending }
}

const answerRegions = (request: Request): DataGridRowsResult<Order> =>
  request.groupKeys.length === 0
    ? {
        rows: [group("North", 12), group("South", 5)],
        rowCount: 2,
        childCounts: [3, 1],
      }
    : { rows: northOrders, rowCount: 3 }

test("opening a Group Row shows skeleton rows while its children load, then the children", async () => {
  const { dataSource, pending } = gatedServer(answerRegions)
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      initialState={{ grouping: ["region"] }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  await expect.poll(() => pending.length).toBe(1)
  pending[0]!.release()

  await grid
    .getByRole("row")
    .filter({ hasText: "North" })
    .getByRole("button", { name: "Expand" })
    .click()
  await expect.poll(() => pending.length).toBe(2)
  expect(pending[1]!.request).toMatchObject({
    startRow: 0,
    endRow: 100,
    grouping: ["region"],
    groupKeys: ["North"],
  })
  const rowTexts = () =>
    [...element.querySelectorAll('[data-slot="data-grid-body"] [role="row"]')]
      .sort(
        (a, b) =>
          Number(a.getAttribute("aria-rowindex")) -
          Number(b.getAttribute("aria-rowindex"))
      )
      .map((row) =>
        row.getAttribute("aria-busy") === "true"
          ? "loading"
          : row.textContent?.replace(/^(Collapse|Expand) /, "")
      )
  // the server said North holds 3 rows, so 3 skeleton rows stand in for them
  expect(rowTexts()).toEqual([
    "North (3)12",
    "loading",
    "loading",
    "loading",
    "South (1)5",
  ])

  pending[1]!.release()
  await expect
    .poll(rowTexts)
    .toEqual(["North (3)12", "Lamp4", "Desk7", "Lamp1", "South (1)5"])
  await expect.element(grid).toHaveAttribute("aria-rowcount", "6")
  const lamp = element.querySelector('[aria-rowindex="3"]')!
  expect(lamp.getAttribute("aria-level")).toBe("2")
})

test("closing and opening a Group Row again uses the cache until the sort changes", async () => {
  const { dataSource, pending } = gatedServer(answerRegions)
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      initialState={{ grouping: ["region"] }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  const releaseAll = () => {
    for (const request of pending) request.release()
  }
  await expect.poll(() => pending.length).toBe(1)
  releaseAll()
  await grid
    .getByRole("row")
    .filter({ hasText: "North" })
    .getByRole("button", { name: "Expand" })
    .click()
  await expect.poll(() => pending.length).toBe(2)
  releaseAll()
  await expect
    .element(grid.getByRole("gridcell", { name: "Desk", exact: true }))
    .toBeVisible()

  await grid
    .getByRole("row")
    .filter({ hasText: "North" })
    .getByRole("button", { name: "Collapse" })
    .click()
  await expect
    .element(grid.getByRole("gridcell", { name: "Desk", exact: true }))
    .not.toBeInTheDocument()
  await grid
    .getByRole("row")
    .filter({ hasText: "North" })
    .getByRole("button", { name: "Expand" })
    .click()
  await expect
    .element(grid.getByRole("gridcell", { name: "Desk", exact: true }))
    .toBeVisible()
  expect(pending).toHaveLength(2)

  await grid.getByRole("button", { name: "Quantity", exact: true }).click()
  // the top level and the open group load again with the new sort
  await expect.poll(() => pending.length).toBe(3)
  releaseAll()
  await expect.poll(() => pending.length).toBe(4)
  expect(pending.slice(2).map(({ request }) => request)).toMatchObject([
    { groupKeys: [], sorting: [{ id: "quantity", desc: false }] },
    { groupKeys: ["North"], sorting: [{ id: "quantity", desc: false }] },
  ])
})

const allOrders: Order[] = [
  ...northOrders,
  { id: "o4", region: "South", product: "Lamp", quantity: 10 },
  { id: "o5", region: "South", product: "Chair", quantity: 2 },
]

function recorded(source: DataGridDataSource<Order>) {
  const requests: Request[] = []
  const dataSource: DataGridDataSource<Order> = {
    getRows: (request) => {
      const { signal: _signal, ...rest } = request
      requests.push(rest)
      return source.getRows(request)
    },
  }
  return { dataSource, requests }
}

test("the in-memory Data Source groups level by level and aggregates each Group Row", async () => {
  const { dataSource, requests } = recorded(createInMemoryDataSource(allOrders))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      initialState={{ grouping: ["region", "product"] }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  const quantityOf = (text: string) =>
    rowWith(element, text)?.querySelector('[data-column-id="quantity"]')
      ?.textContent
  await expect.poll(() => quantityOf("North (3)")).toBe("12")
  expect(quantityOf("South (2)")).toBe("12")

  await grid
    .getByRole("row")
    .filter({ hasText: "North" })
    .getByRole("button", { name: "Expand" })
    .click()
  await expect.poll(() => quantityOf("Lamp (2)")).toBe("5")
  expect(quantityOf("Desk (1)")).toBe("7")

  await grid
    .getByRole("row")
    .filter({ hasText: "Lamp (2)" })
    .getByRole("button", { name: "Expand" })
    .click()
  await expect
    .poll(() => element.querySelectorAll('[aria-level="3"]').length)
    .toBe(2)
  expect(requests.map((request) => request.groupKeys)).toEqual([
    [],
    ["North"],
    ["North", "Lamp"],
  ])
})

test("choosing another Aggregation asks the server again for it", async () => {
  const { dataSource, requests } = recorded(createInMemoryDataSource(allOrders))
  const props = {
    "aria-label": "Orders",
    columns,
    dataSource,
    getRowId: (order: Order) => order.id,
    style: { height: 300, width: 400 },
  }
  const screen = await render(
    <DataGrid {...props} state={{ grouping: ["region"] }} />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  const quantityOf = (text: string) =>
    rowWith(element, text)?.querySelector('[data-column-id="quantity"]')
      ?.textContent
  await expect.poll(() => quantityOf("North (3)")).toBe("12")

  await screen.rerender(
    <DataGrid
      {...props}
      state={{ grouping: ["region"], columnAggregation: { quantity: "max" } }}
    />
  )
  await expect.poll(() => quantityOf("North (3)")).toBe("7")
  expect(requests.at(-1)?.aggregations).toEqual({ quantity: "max" })
})

test("a Group Row whose children fail to load shows the error under it, and Retry loads them", async () => {
  let fail = true
  const { dataSource, requests } = groupServer((request) => {
    if (request.groupKeys.length && fail) throw new Error("Server error")
    return answerRegions(request)
  })
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      initialState={{
        grouping: ["region"],
        expanded: { "region:North": true },
      }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  await expect.element(grid.getByText("Couldn't load these rows")).toBeVisible()
  const error = (
    grid.getByText("Couldn't load these rows").element() as HTMLElement
  ).closest('[role="row"]')
  // the error stands in for North's 3 rows, between North and South
  expect(error?.getAttribute("aria-rowindex")).toBe("3")
  await expect
    .element(grid.getByRole("row").filter({ hasText: "South (1)" }))
    .toHaveAttribute("aria-rowindex", "6")

  fail = false
  await grid.getByRole("button", { name: "Retry" }).click()
  await expect
    .element(grid.getByRole("gridcell", { name: "Desk", exact: true }))
    .toBeVisible()
  expect(requests.map((request) => request.groupKeys)).toEqual([
    [],
    ["North"],
    ["North"],
  ])
})

test("server paging pages through top-level Group Rows; an open group shows all its children", async () => {
  const { dataSource, requests } = recorded(
    createInMemoryDataSource([
      ...allOrders,
      { id: "o6", region: "West", product: "Desk", quantity: 1 },
    ])
  )
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      serverPaging
      initialState={{
        grouping: ["region"],
        pagination: { pageIndex: 0, pageSize: 2 },
      }}
      style={{ height: 400, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  const pagination = page.getByRole("navigation", { name: "Pagination" })
  await expect.poll(() => rowWith(element, "North (3)")).toBeTruthy()
  await expect.element(pagination.getByText("1–2 of 3")).toBeVisible()
  expect(rowWith(element, "West")).toBeUndefined()

  await grid
    .getByRole("row")
    .filter({ hasText: "North" })
    .getByRole("button", { name: "Expand" })
    .click()
  await expect
    .poll(() => element.querySelectorAll('[aria-level="2"]').length)
    .toBe(3)
  await expect.element(pagination.getByText("1–2 of 3")).toBeVisible()

  await pagination.getByRole("button", { name: "Next page" }).click()
  await expect.poll(() => rowWith(element, "West (1)")).toBeTruthy()
  expect(rowWith(element, "North")).toBeUndefined()
  expect(requests.at(-1)).toMatchObject({ groupKeys: [], pageIndex: 1 })
})
