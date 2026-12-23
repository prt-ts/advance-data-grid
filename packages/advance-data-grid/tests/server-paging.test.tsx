import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  functionalUpdate,
  type PaginationState,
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

const orders: Order[] = Array.from({ length: 95 }, (_, index) => ({
  id: `o${index + 1}`,
  product: `Product ${index + 1}`,
  quantity: (index * 7) % 95,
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

const productCell = (name: string) =>
  page
    .getByRole("grid", { name: "Orders" })
    .getByRole("gridcell", { name, exact: true })

const pagination = () => page.getByRole("navigation", { name: "Pagination" })

test("page-number mode requests one page at a time and shows page controls", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      serverPaging
      initialState={{ pagination: { pageIndex: 0, pageSize: 20 } }}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )

  await expect.element(productCell("Product 1")).toBeVisible()
  expect(requests).toEqual([
    {
      startRow: 0,
      endRow: 20,
      pageIndex: 0,
      pageSize: 20,
      sorting: [],
      columnFilters: [],
      quickSearch: "",
      advancedFilter: null,
      grouping: [],
      groupKeys: [],
      aggregations: {},
    },
  ])
  await expect.element(pagination().getByText("1–20 of 95")).toBeVisible()
  await expect
    .element(pagination().getByRole("button", { name: "Page 1" }))
    .toHaveAttribute("aria-current", "page")
  await expect
    .element(pagination().getByRole("button", { name: "Page 5" }))
    .toBeVisible()
  await expect
    .element(pagination().getByRole("button", { name: "Previous page" }))
    .toBeDisabled()

  await pagination().getByRole("button", { name: "Next page" }).click()
  await expect.element(productCell("Product 21")).toBeVisible()
  expect(productCell("Product 1").query()).toBeNull()
  expect(requests.at(-1)).toMatchObject({
    startRow: 20,
    endRow: 40,
    pageIndex: 1,
  })
  await expect.element(pagination().getByText("21–40 of 95")).toBeVisible()
  await expect
    .element(page.getByRole("grid", { name: "Orders" }))
    .toHaveAttribute("aria-rowcount", "21")

  await pagination().getByRole("button", { name: "Last page" }).click()
  await expect.element(productCell("Product 81")).toBeVisible()
  await expect.element(pagination().getByText("81–95 of 95")).toBeVisible()
  await expect
    .element(page.getByRole("grid", { name: "Orders" }))
    .toHaveAttribute("aria-rowcount", "16")
  await expect
    .element(pagination().getByRole("button", { name: "Next page" }))
    .toBeDisabled()
  expect(requests.map((request) => request.startRow)).toEqual([0, 20, 80])
})

test("page size and page index can be set and controlled from outside", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  const changes: PaginationState[] = []
  function Host() {
    const [pagination, setPagination] = useState<PaginationState>({
      pageIndex: 2,
      pageSize: 10,
    })
    return (
      <>
        <button
          type="button"
          onClick={() => setPagination({ ...pagination, pageIndex: 4 })}
        >
          Go to page 5
        </button>
        <DataGrid
          aria-label="Orders"
          columns={columns}
          dataSource={dataSource}
          serverPaging
          state={{ pagination }}
          onPaginationChange={(updater) => {
            const next = functionalUpdate(updater, pagination)
            changes.push(next)
            setPagination(next)
          }}
          getRowId={(order) => order.id}
          style={{ height: 300, width: 500 }}
        />
      </>
    )
  }
  await render(<Host />)

  await expect.element(productCell("Product 21")).toBeVisible()
  expect(requests).toMatchObject([{ startRow: 20, endRow: 30, pageIndex: 2 }])
  await expect.element(pagination().getByText("21–30 of 95")).toBeVisible()

  await userEvent.selectOptions(
    pagination().getByRole("combobox", { name: "Rows per page" }),
    "20"
  )
  expect(changes).toEqual([{ pageIndex: 1, pageSize: 20 }])
  await expect.element(pagination().getByText("21–40 of 95")).toBeVisible()
  expect(requests.at(-1)).toMatchObject({
    startRow: 20,
    endRow: 40,
    pageIndex: 1,
    pageSize: 20,
  })

  await page.getByRole("button", { name: "Go to page 5" }).click()
  await expect.element(productCell("Product 81")).toBeVisible()
  expect(requests.at(-1)).toMatchObject({ startRow: 80, pageIndex: 4 })
  await expect
    .element(pagination().getByRole("button", { name: "Page 5" }))
    .toHaveAttribute("aria-current", "page")
})

test("sorting goes back to the first page without asking for the old page", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={dataSource}
      serverPaging
      initialState={{ pagination: { pageIndex: 2, pageSize: 20 } }}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  await expect.element(productCell("Product 41")).toBeVisible()

  await page
    .getByRole("grid", { name: "Orders" })
    .getByRole("button", { name: "Quantity", exact: true })
    .click()
  await expect
    .element(pagination().getByRole("button", { name: "Page 1" }))
    .toHaveAttribute("aria-current", "page")
  await expect.element(pagination().getByText("1–20 of 95")).toBeVisible()
  await expect
    .poll(
      () =>
        page
          .getByRole("grid", { name: "Orders" })
          .element()
          .querySelector('[aria-rowindex="2"] [data-column-id="quantity"]')
          ?.textContent
    )
    .toBe("0")
  expect(requests.slice(1)).toEqual([
    {
      startRow: 0,
      endRow: 20,
      pageIndex: 0,
      pageSize: 20,
      sorting: [{ id: "quantity", desc: false }],
      columnFilters: [],
      quickSearch: "",
      advancedFilter: null,
      grouping: [],
      groupKeys: [],
      aggregations: {},
    },
  ])
})

test("changing the filters goes back to the first page and tells a controlling consumer", async () => {
  const { dataSource, requests } = recording(createInMemoryDataSource(orders))
  const changes: PaginationState[] = []
  function Host({ filter }: { filter?: string }) {
    const [pagination, setPagination] = useState<PaginationState>({
      pageIndex: 3,
      pageSize: 10,
    })
    return (
      <DataGrid
        aria-label="Orders"
        columns={columns}
        dataSource={dataSource}
        serverPaging
        state={{
          pagination,
          columnFilters: filter ? [{ id: "product", value: filter }] : [],
        }}
        onPaginationChange={(updater) => {
          const next = functionalUpdate(updater, pagination)
          changes.push(next)
          setPagination(next)
        }}
        getRowId={(order) => order.id}
        style={{ height: 300, width: 500 }}
      />
    )
  }
  const screen = await render(<Host />)
  await expect.element(productCell("Product 31")).toBeVisible()

  await screen.rerender(<Host filter="Product 1" />)
  await expect.element(productCell("Product 1")).toBeVisible()
  expect(changes).toEqual([{ pageIndex: 0, pageSize: 10 }])
  expect(
    requests.map(({ startRow, pageIndex }) => [startRow, pageIndex])
  ).toEqual([
    [30, 3],
    [0, 0],
  ])
  await expect.element(pagination().getByText("1–10 of 11")).toBeVisible()
})

test("without a row count, Next stays on until a page comes back short", async () => {
  await render(
    <DataGrid
      aria-label="Orders"
      columns={columns}
      dataSource={createInMemoryDataSource(orders.slice(0, 50), {
        reportRowCount: false,
      })}
      serverPaging
      initialState={{ pagination: { pageIndex: 0, pageSize: 20 } }}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 500 }}
    />
  )
  await expect.element(productCell("Product 1")).toBeVisible()
  await expect
    .element(pagination().getByText("1–20", { exact: true }))
    .toBeVisible()
  const last = pagination().getByRole("button", { name: "Last page" })
  const next = pagination().getByRole("button", { name: "Next page" })
  await expect.element(last).toBeDisabled()
  await next.click()
  await expect.element(productCell("Product 21")).toBeVisible()
  await expect.element(next).toBeEnabled()
  await next.click()
  await expect.element(productCell("Product 41")).toBeVisible()
  await expect.element(pagination().getByText("41–50 of 50")).toBeVisible()
  await expect.element(next).toBeDisabled()
  await expect
    .element(pagination().getByRole("button", { name: "Page 3" }))
    .toHaveAttribute("aria-current", "page")
})
