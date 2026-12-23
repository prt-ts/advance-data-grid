import "./host-theme.css"
import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  useDataGrid,
  type AdvancedFilterModel,
  type DataGridDataSource,
  type DataGridRowsRequest,
  type DataGridSetFilterValuesRequest,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  region: string
  status: string
}

// "Polar" only appears after the first block
const orders: Order[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `o${index + 1}`,
  region: index >= 900 ? "Polar" : ["North", "South"][index % 2]!,
  status: index % 3 === 0 ? "Open" : "Closed",
}))

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Id", size: 80 },
  { accessorKey: "region", header: "Region", filter: "set" },
  { accessorKey: "status", header: "Status", filter: "set" },
]

type ValuesRequest = Omit<DataGridSetFilterValuesRequest, "signal">
type RowsRequest = Omit<DataGridRowsRequest, "signal">

function recording<TData>(source: DataGridDataSource<TData>) {
  const valueRequests: ValuesRequest[] = []
  const rowRequests: RowsRequest[] = []
  const dataSource: DataGridDataSource<TData> = {
    getRows: (request) => {
      const { signal: _signal, ...rest } = request
      rowRequests.push(rest)
      return source.getRows(request)
    },
    getSetFilterValues: (request) => {
      const { signal: _signal, ...rest } = request
      valueRequests.push(rest)
      return source.getSetFilterValues!(request)
    },
  }
  return { dataSource, valueRequests, rowRequests }
}

async function openFilter(column: string) {
  await page
    .getByRole("button", { name: new RegExp(`^Filter ${column}`) })
    .click()
  const dialog = page.getByRole("dialog", { name: `Filter ${column}` })
  await expect.element(dialog).toBeVisible()
  return dialog
}

function entryNames(filter: ReturnType<typeof page.getByRole>) {
  return filter
    .getByRole("group", { name: "Values" })
    .getByRole("checkbox")
    .elements()
    .map((checkbox) => checkbox.getAttribute("aria-label") ?? "")
}

test("the Set Filter lists the Data Source's values, covering rows not loaded", async () => {
  const { dataSource, valueRequests } = recording(
    createInMemoryDataSource(orders)
  )
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 400 }}
    />
  )
  await expect
    .element(screen.getByRole("gridcell", { name: "o1", exact: true }))
    .toBeVisible()

  const filter = await openFilter("Region")
  await expect
    .element(filter.getByRole("checkbox", { name: "Polar" }))
    .toBeVisible()
  expect(entryNames(filter)).toEqual(["North", "Polar", "South"])
  await expect.element(filter.getByText("100", { exact: true })).toBeVisible()
  expect(valueRequests).toEqual([
    {
      columnId: "region",
      columnFilters: [],
      quickSearch: "",
      advancedFilter: null,
    },
  ])
})

test("the values follow the other columns' filters, and ticking sends a Set Filter to the Data Source", async () => {
  const { dataSource, valueRequests, rowRequests } = recording(
    createInMemoryDataSource(orders)
  )
  await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 400 }}
    />
  )

  const region = await openFilter("Region")
  await region.getByRole("checkbox", { name: "Polar" }).click()
  await expect
    .element(page.getByRole("button", { name: "Filter Region (filtered)" }))
    .toBeVisible()
  await expect
    .poll(() => rowRequests.at(-1)?.columnFilters)
    .toEqual([
      { id: "region", value: { kind: "set", values: ["North", "South"] } },
    ])
  await expect
    .element(page.getByRole("grid", { name: "Orders" }))
    .toHaveAttribute("aria-rowcount", "901")
  await userEvent.keyboard("{Escape}")

  const status = await openFilter("Status")
  await expect
    .element(status.getByRole("checkbox", { name: "Open" }))
    .toBeVisible()
  await expect.element(status.getByText("300", { exact: true })).toBeVisible()
  expect(valueRequests.at(-1)).toEqual({
    columnId: "status",
    columnFilters: [
      { id: "region", value: { kind: "set", values: ["North", "South"] } },
    ],
    quickSearch: "",
    advancedFilter: null,
  })
  await userEvent.keyboard("{Escape}")

  // its own filter doesn't narrow its list
  const count = valueRequests.length
  const again = await openFilter("Region")
  expect(entryNames(again)).toEqual(["North", "Polar", "South"])
  expect(valueRequests.length).toBe(count)
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

test("the Set Filter shows loading while the values are on their way, and an error with a retry", async () => {
  const source = createInMemoryDataSource(orders)
  const gates: ReturnType<typeof deferred<void>>[] = []
  const dataSource: DataGridDataSource<Order> = {
    getRows: source.getRows,
    getSetFilterValues: (request) => {
      const gate = deferred<void>()
      gates.push(gate)
      return gate.promise.then(() => source.getSetFilterValues!(request))
    },
  }
  await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 400 }}
    />
  )

  const filter = await openFilter("Region")
  await expect.element(filter.getByText("Loading values")).toBeVisible()
  expect(filter.getByRole("checkbox").elements()).toEqual([])

  gates[0]!.reject(new Error("Server error"))
  await expect
    .element(filter.getByRole("alert"))
    .toHaveTextContent("Couldn't load values")
  await filter.getByRole("button", { name: "Retry" }).click()
  await expect.element(filter.getByText("Loading values")).toBeVisible()

  gates[1]!.resolve()
  await expect
    .element(filter.getByRole("checkbox", { name: "Polar" }))
    .toBeVisible()
  await expect
    .element(filter.getByText("Loading values"))
    .not.toBeInTheDocument()
  expect(gates).toHaveLength(2)
})

test("Data Source values show with the column's format, or the label the Data Source gives", async () => {
  interface Item {
    id: string
    price: number
  }
  const items: Item[] = [{ id: "a", price: 5 }]
  const source = createInMemoryDataSource(items)
  const dataSource: DataGridDataSource<Item> = {
    getRows: source.getRows,
    getSetFilterValues: async () => [
      1200,
      { value: 30, label: "Thirty", count: 4 },
      null,
    ],
  }
  await render(
    <DataGrid
      aria-label="Items"
      columns={[
        { accessorKey: "id", header: "Id", size: 80 },
        {
          accessorKey: "price",
          header: "Price",
          dataType: "currency",
          filter: "set",
        },
      ]}
      dataSource={dataSource}
      getRowId={(item) => item.id}
      style={{ height: 300, width: 400 }}
    />
  )

  const filter = await openFilter("Price")
  await expect
    .element(filter.getByRole("checkbox", { name: "Thirty" }))
    .toBeVisible()
  expect(entryNames(filter)).toEqual(["$1,200.00", "Thirty", "(Blanks)"])
  await expect.element(filter.getByText("4", { exact: true })).toBeVisible()
})

const openOnly: AdvancedFilterModel = {
  kind: "group",
  join: "and",
  children: [
    {
      kind: "condition",
      columnId: "status",
      condition: "equals",
      values: ["Open"],
    },
  ],
}

test("the values follow the Advanced Filter, and the grid says no rows match it", async () => {
  const { dataSource, valueRequests } = recording(
    createInMemoryDataSource(orders)
  )
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      initialState={{ advancedFilter: openOnly }}
      style={{ height: 300, width: 400 }}
    />
  )
  const region = await openFilter("Region")
  await expect
    .element(region.getByRole("checkbox", { name: "Polar" }))
    .toBeVisible()
  await expect.element(region.getByText("34", { exact: true })).toBeVisible()
  expect(valueRequests.at(-1)?.advancedFilter).toEqual(openOnly)
  await userEvent.keyboard("{Escape}")

  await screen.rerender(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      state={{
        advancedFilter: {
          ...openOnly,
          children: [
            {
              kind: "condition",
              columnId: "status",
              condition: "equals",
              values: ["Nothing"],
            },
          ],
        },
      }}
      style={{ height: 300, width: 400 }}
    />
  )
  await expect
    .element(
      screen
        .getByRole("grid", { name: "Orders" })
        .getByText("No rows match the filters")
    )
    .toBeVisible()
})

function RefreshableOrders({
  dataSource,
}: {
  dataSource: DataGridDataSource<Order>
}) {
  const grid = useDataGrid({
    columns,
    dataSource,
    getRowId: (order) => order.id,
  })
  return (
    <>
      <button onClick={() => grid.refreshServerRows()}>Refresh</button>
      <DataGridRoot grid={grid} aria-label="Orders" style={{ height: 300 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    </>
  )
}

test("refreshing the server rows fetches the Set Filter values again", async () => {
  const { dataSource, valueRequests } = recording(
    createInMemoryDataSource(orders)
  )
  const screen = await render(<RefreshableOrders dataSource={dataSource} />)
  const region = await openFilter("Region")
  await expect
    .element(region.getByRole("checkbox", { name: "Polar" }))
    .toBeVisible()
  await userEvent.keyboard("{Escape}")
  expect(valueRequests).toHaveLength(1)

  await screen.getByRole("button", { name: "Refresh" }).click()
  const again = await openFilter("Region")
  await expect
    .element(again.getByRole("checkbox", { name: "Polar" }))
    .toBeVisible()
  expect(valueRequests).toHaveLength(2)
})
