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
  type DataGridDataSource,
  type DataGridRowsRequest,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `o${index + 1}`,
  product: `Product ${index + 1}`,
  quantity: (index * 7) % 1000,
}))

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Id", size: 80 },
  { accessorKey: "product", header: "Product", size: 180 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

type Request = Omit<DataGridRowsRequest, "signal">

function recording<TData>(source: DataGridDataSource<TData>) {
  const requests: Request[] = []
  const dataSource: DataGridDataSource<TData> = {
    getRows: (request) => {
      const { signal: _signal, ...rest } = request
      requests.push(rest)
      return source.getRows(request)
    },
  }
  return { dataSource, requests }
}

test("the grid shows the first block of rows from the Data Source", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "1001")
  expect(requests).toEqual([
    {
      startRow: 0,
      endRow: 100,
      sorting: [],
      columnFilters: [],
      quickSearch: "",
      advancedFilter: null,
      grouping: [],
      groupKeys: [],
      aggregations: {},
    },
  ])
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

// A Data Source whose responses the test releases one by one.
function controlled<TData>(source: DataGridDataSource<TData>) {
  const pending: {
    request: Request
    signal: AbortSignal
    release: () => Promise<void>
    fail: () => void
  }[] = []
  const dataSource: DataGridDataSource<TData> = {
    getRows: (request) => {
      const { signal: _signal, ...rest } = request
      const gate = deferred<void>()
      pending.push({
        request: rest,
        signal: request.signal,
        release: async () => gate.resolve(),
        fail: () => gate.reject(new Error("Server error")),
      })
      // answers even when aborted, like a server that ignores the signal
      return gate.promise.then(() =>
        source.getRows({ ...request, signal: new AbortController().signal })
      )
    },
  }
  return { dataSource, pending }
}

const bodyRows = (grid: HTMLElement) => [
  ...grid.querySelectorAll('[data-slot="data-grid-body"] [role="row"]'),
]

const cellTexts = (grid: HTMLElement, columnId: string) =>
  [
    ...grid.querySelectorAll(
      `[data-slot="data-grid-body"] [role="row"]:not([aria-busy]) [role="gridcell"][data-column-id="${columnId}"]`
    ),
  ]
    .sort(
      (a, b) =>
        Number(a.parentElement?.getAttribute("aria-rowindex")) -
        Number(b.parentElement?.getAttribute("aria-rowindex"))
    )
    .map((cell) => cell.textContent)

test("scrolling shows the Loading Skeleton for rows not loaded and fetches their block", async () => {
  const { dataSource, pending } = controlled(createInMemoryDataSource(orders))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      serverBlockSize={50}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement

  await expect.poll(() => pending.length).toBe(1)
  expect(bodyRows(element).length).toBeGreaterThan(0)
  expect(
    bodyRows(element).every((row) => row.getAttribute("aria-busy") === "true")
  ).toBe(true)
  await pending[0]!.release()
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()

  element.scrollTop = 36 * 510
  await expect
    .poll(() => pending.map((p) => p.request.startRow))
    .toEqual([0, 500])
  expect(pending[1]!.request.endRow).toBe(550)
  await expect
    .element(grid.getByRole("row").filter({ hasText: "Product 511" }))
    .not.toBeInTheDocument()
  expect(
    element.querySelector('[aria-rowindex="512"]')?.getAttribute("aria-busy")
  ).toBe("true")

  await pending[1]!.release()
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 511", exact: true }))
    .toBeInTheDocument()
  expect(element.querySelector('[aria-rowindex="512"]')?.textContent).toContain(
    "Product 511"
  )
})

test("sorting clears the cache, asks again with the new sort, and ignores the earlier response", async () => {
  const { dataSource, pending } = controlled(createInMemoryDataSource(orders))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  await expect.poll(() => pending.length).toBe(1)

  await grid.getByRole("button", { name: "Quantity", exact: true }).click()
  await expect.poll(() => pending.length).toBe(2)
  expect(pending[1]!.request.sorting).toEqual([{ id: "quantity", desc: false }])

  expect(pending[0]!.signal.aborted).toBe(true)

  await pending[1]!.release()
  await expect.poll(() => cellTexts(element, "quantity")[0]).toBe("0")
  await pending[0]!.release()
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(cellTexts(element, "quantity").slice(0, 3)).toEqual(["0", "1", "2"])
})

test("filtering clears the cache and the Data Source receives the filter", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  const props = {
    "aria-label": "Orders",
    columns,
    dataSource,
    getRowId: (order: Order) => order.id,
    style: { height: 300, width: 500 },
  }
  const screen = await render(<DataGrid {...props} />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()

  const filter = {
    kind: "condition" as const,
    join: "and" as const,
    conditions: [{ condition: "equals", values: ["Product 42"] }],
  }
  await screen.rerender(
    <DataGrid
      {...props}
      state={{ columnFilters: [{ id: "product", value: filter }] }}
    />
  )
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 42", exact: true }))
    .toBeVisible()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "2")
  expect(requests.at(-1)).toEqual({
    startRow: 0,
    endRow: 100,
    sorting: [],
    columnFilters: [{ id: "product", value: filter }],
    quickSearch: "",
    advancedFilter: null,
    grouping: [],
    groupKeys: [],
    aggregations: {},
  })
})

test("the Data Source receives the Advanced Filter without its unfinished conditions", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
      initialState={{
        advancedFilter: {
          kind: "group",
          join: "and",
          children: [
            {
              kind: "condition",
              columnId: "product",
              condition: "equals",
              values: ["Product 42"],
            },
            {
              kind: "condition",
              columnId: "quantity",
              condition: "greaterThan",
            },
          ],
        },
      }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 42", exact: true }))
    .toBeVisible()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "2")
  expect(requests.at(-1)?.advancedFilter).toEqual({
    kind: "group",
    join: "and",
    children: [
      {
        kind: "condition",
        columnId: "product",
        condition: "equals",
        values: ["Product 42"],
      },
    ],
  })
})

test("a failed block shows an error with a retry that loads it again", async () => {
  let fail = true
  const inner = createInMemoryDataSource(orders)
  const { dataSource, requests } = recording<Order>({
    getRows: (request) =>
      fail ? Promise.reject(new Error("Server error")) : inner.getRows(request),
  })
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect.element(grid.getByText("Couldn't load these rows")).toBeVisible()
  expect(
    grid.getByRole("gridcell", { name: "Product 1", exact: true }).query()
  ).toBeNull()

  fail = false
  await grid.getByRole("button", { name: "Retry" }).click()
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  expect(grid.getByText("Couldn't load these rows").query()).toBeNull()
  expect(requests.map((request) => request.startRow)).toEqual([0, 0])
})

test("without a row count the grid keeps loading blocks until one comes back short", async () => {
  const { dataSource, requests } = recording(
    createInMemoryDataSource(orders.slice(0, 120), { reportRowCount: false })
  )
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      serverBlockSize={50}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "-1")

  for (let i = 0; i < 4; i++) {
    element.scrollTop = element.scrollHeight
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 120", exact: true }))
    .toBeVisible()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "121")
  expect(requests.map((request) => request.startRow)).toEqual([0, 50, 100])
})

test("a Data Source with no matching rows shows the empty state", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={createInMemoryDataSource<Order>([])}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect.element(grid.getByText("No rows")).toBeVisible()
})

test("a response for an earlier filter arriving last changes nothing", async () => {
  const { dataSource, pending } = controlled(createInMemoryDataSource(orders))
  const props = {
    "aria-label": "Orders",
    columns,
    dataSource,
    getRowId: (order: Order) => order.id,
    style: { height: 300, width: 500 },
  }
  const screen = await render(<DataGrid {...props} />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect.poll(() => pending.length).toBe(1)

  await screen.rerender(
    <DataGrid
      {...props}
      state={{ columnFilters: [{ id: "product", value: "Product 999" }] }}
    />
  )
  await expect.poll(() => pending.length).toBe(2)
  await pending[1]!.release()
  await expect.element(grid).toHaveAttribute("aria-rowcount", "2")
  await pending[0]!.release()
  await new Promise((resolve) => setTimeout(resolve, 50))
  await expect.element(grid).toHaveAttribute("aria-rowcount", "2")
  expect(
    grid.getByRole("gridcell", { name: "Product 1", exact: true }).query()
  ).toBeNull()
})

test("Find steps to a match below rows that are not loaded", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={createInMemoryDataSource(orders)}
      serverBlockSize={50}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  element.scrollTop = 36 * 510
  const target = grid.getByRole("gridcell", {
    name: "Product 511",
    exact: true,
  })
  await expect.element(target).toBeVisible()

  await target.click()
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  await userEvent.keyboard("Product 51")
  const status = screen
    .getByRole("search")
    .element()
    .querySelector("[aria-live]")!
  await expect.poll(() => status.textContent).toMatch(/ of 10$/)
  await userEvent.keyboard("{Enter}")
  await userEvent.keyboard("{Shift>}{Enter}{/Shift}")
  await userEvent.keyboard("{Shift>}{Enter}{/Shift}")
  await expect.poll(() => status.textContent).toMatch(/ of 10$/)
  expect(
    element.querySelector('[data-find-match="active"]')?.textContent
  ).toMatch(/^Product 51\d$/)
})

test("a Set Filter on a server grid lists the loaded values and sends its model", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  await render(
    <DataGrid
      aria-label="Orders"
      columns={[
        columns[0]!,
        { accessorKey: "product", header: "Product", filter: "set" },
      ]}
      dataSource={dataSource}
      serverBlockSize={50}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = page.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()

  await page
    .getByRole("button", { name: "Filter Product", exact: true })
    .click()
  const filter = page.getByRole("dialog", { name: "Filter Product" })
  await expect
    .element(filter.getByRole("checkbox", { name: "Product 2", exact: true }))
    .toBeInTheDocument()
  await filter.getByRole("checkbox", { name: "(Select all)" }).click()
  await expect
    .poll(() => requests.at(-1)?.columnFilters)
    .toEqual([{ id: "product", value: { kind: "set", values: [] } }])
})

test("editing a row that isn't loaded does nothing, and an edit survives its row being dropped from the cache", async () => {
  const { dataSource, pending } = controlled(createInMemoryDataSource(orders))
  let grid!: ReturnType<typeof useDataGrid<Order>>
  function Host() {
    grid = useDataGrid({
      columns: columns.map((column) => ({ ...column, editable: true })),
      dataSource,
      serverBlockSize: 50,
      getRowId: (order) => order.id,
    })
    return (
      <DataGridRoot
        grid={grid}
        aria-label="Orders"
        style={{ height: 300, width: 500 }}
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  const screen = await render(<Host />)
  await expect.poll(() => pending.length).toBe(1)
  expect(grid.startEditing("o1", "product")).toBe(false)
  await pending[0]!.release()
  const element = screen.getByRole("grid", { name: "Orders" })
  const product1 = element.getByRole("gridcell", {
    name: "Product 1",
    exact: true,
  })
  await expect.element(product1).toBeVisible()
  expect(grid.startEditing("o900", "product")).toBe(false)

  await product1.click()
  await userEvent.keyboard("{Enter}")
  const editor = page.getByRole("textbox", { name: "Edit Product" })
  await expect.element(editor).toHaveFocus()

  grid.refreshServerRows()
  await expect.poll(() => pending.length).toBe(2)
  await expect.element(editor).not.toBeInTheDocument()
  expect(grid.getEditingCell()).toBeUndefined()
  await pending[1]!.release()
  await expect.element(product1).toBeVisible()
})

test("an inline Data Source doesn't refetch when the host re-renders", async () => {
  const source = createInMemoryDataSource(orders)
  const requests: Request[] = []
  function Host() {
    const [clicks, setClicks] = useState(0)
    return (
      <>
        <button onClick={() => setClicks(clicks + 1)}>Clicked {clicks}</button>
        <DataGrid
          aria-label="Orders"
          columns={columns}
          dataSource={{
            getRows: (request) => {
              const { signal: _signal, ...rest } = request
              requests.push(rest)
              return source.getRows(request)
            },
          }}
          getRowId={(order) => order.id}
          style={{ height: 300, width: 500 }}
        />
      </>
    )
  }
  const screen = await render(<Host />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  await screen.getByRole("button", { name: "Clicked 0" }).click()
  await screen.getByRole("button", { name: "Clicked 1" }).click()
  await expect
    .element(screen.getByRole("button", { name: "Clicked 2" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("gridcell", { name: "Product 1", exact: true }))
    .toBeVisible()
  expect(requests).toHaveLength(1)
})

test("ArrowDown waits on a row that hasn't loaded instead of skipping to a later loaded block", async () => {
  const { dataSource, pending } = controlled(createInMemoryDataSource(orders))
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      serverBlockSize={10}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const element = grid.element() as HTMLElement
  const product = (n: number) =>
    grid.getByRole("gridcell", { name: `Product ${n}`, exact: true })
  await expect.poll(() => pending.length).toBeGreaterThan(0)
  await pending[0]!.release()
  await expect.element(product(1)).toBeVisible()

  // load a block further down, then come back: rows 11+ stay unloaded
  element.scrollTop = 36 * 50
  await expect
    .poll(() => pending.some((p) => p.request.startRow === 50))
    .toBe(true)
  for (const block of pending.filter((p) => p.request.startRow > 10)) {
    await block.release()
  }
  await expect.element(product(51)).toBeInTheDocument()
  element.scrollTop = 0
  await expect.element(product(10)).toBeInTheDocument()

  await product(10).click()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(product(10)).toHaveFocus()
  const next = pending.find((p) => p.request.startRow === 10)!
  await next.release()
  await expect.element(product(11)).toBeInTheDocument()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(product(11)).toHaveFocus()
})
