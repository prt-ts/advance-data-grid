import "./host-theme.css"

import {
  DataGrid,
  DataGridPagination,
  DataGridStatusBar,
  type DataGridColumnDef,
  type DataGridProps,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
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
  quantity: index + 1,
}))

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", size: 180 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

const options = {
  data: orders,
  columns,
  getRowId: (order: Order) => order.id,
  enablePagination: true,
  initialState: { pagination: { pageIndex: 0, pageSize: 20 } },
}

function Orders(props: Partial<DataGridProps<Order>>) {
  return (
    <DataGrid
      aria-label="Orders"
      style={{ height: 300, width: 700 }}
      {...options}
      {...props}
    />
  )
}

const statusBar = () => page.getByRole("group", { name: "Status bar" })
const pagination = () => page.getByRole("navigation", { name: "Pagination" })

test("a status bar template gets the numbers and places the built-in pieces", async () => {
  await render(
    <Orders
      quickSearch
      statusBar={({ rows, summary, parts }) => (
        <>
          <b>
            {rows?.shown} of {rows?.total} orders, {summary?.sum ?? "no"} sum
          </b>
          {parts.figures}
        </>
      )}
    />
  )
  await expect
    .element(statusBar())
    .toMatchTextContent(/^95 of 95 orders, no sum$/)

  await page.getByRole("gridcell", { name: "2", exact: true }).click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await expect.element(statusBar()).toMatchTextContent("95 of 95 orders, 5 sum")
  await expect.element(statusBar()).toMatchTextContent("Average: 2.5")

  await page.getByRole("searchbox").fill("Product 9")
  await expect.element(statusBar()).toMatchTextContent("7 of 95 orders")
})

test("a pagination template gets the page's numbers and can turn pages", async () => {
  await render(
    <Orders
      pagination={({ grid, parts, ...at }) => (
        <>
          <button type="button" onClick={() => grid.nextPage()}>
            More
          </button>
          <output>
            {`page ${at.pageIndex + 1}/${at.pageCount}, ${at.firstRow}-${at.lastRow} of ${at.total}, by ${at.pageSize}`}
          </output>
          {parts.pageSize}
        </>
      )}
    />
  )
  const output = pagination().getByRole("status")
  await expect.element(output).toMatchTextContent("page 1/5, 1-20 of 95, by 20")
  await pagination().getByRole("button", { name: "More" }).click()
  await expect
    .element(output)
    .toMatchTextContent("page 2/5, 21-40 of 95, by 20")
  await pagination().getByLabelText("Rows per page").selectOptions("50")
  await expect.element(output).toMatchTextContent("by 50")
  // the pieces the template left out
  expect(
    pagination().getByRole("button", { name: "Next page" }).query()
  ).toBeNull()
})

test("the parts take the same templates on their own", async () => {
  function Parts() {
    const grid = useDataGrid(options)
    return (
      <>
        <DataGridStatusBar grid={grid}>
          {({ parts }) => <>{parts.rows} in the shop</>}
        </DataGridStatusBar>
        <DataGridPagination grid={grid}>
          {({ parts }) => (
            <>
              {parts.pages}
              {parts.range}
            </>
          )}
        </DataGridPagination>
      </>
    )
  }
  await render(<Parts />)
  await expect.element(statusBar()).toMatchTextContent("Rows: 95 in the shop")
  await pagination()
    .getByRole("button", { name: "Next page", exact: true })
    .click()
  await expect.element(pagination()).toMatchTextContent("21–40 of 95")
  expect(pagination().getByRole("combobox").query()).toBeNull()
})
