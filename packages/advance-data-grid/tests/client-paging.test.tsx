import "./host-theme.css"

import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type DataGridProps,
  type PaginationState,
} from "@prt-ts/advance-data-grid"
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
  quantity: index + 1,
}))

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", size: 180 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

function Orders(props: Partial<DataGridProps<Order>>) {
  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      enablePagination
      initialState={{ pagination: { pageIndex: 0, pageSize: 20 } }}
      style={{ height: 300, width: 600 }}
      {...props}
    />
  )
}

const grid = () => page.getByRole("grid", { name: "Orders" })
const cell = (name: string) =>
  grid().getByRole("gridcell", { name, exact: true })
const pagination = () => page.getByRole("navigation", { name: "Pagination" })
const button = (name: string) =>
  pagination().getByRole("button", { name, exact: true })
const scroller = () =>
  [grid().element(), ...grid().element().querySelectorAll("*")].find(
    (element) =>
      element.scrollHeight > element.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(element).overflowY)
  )!

function copied() {
  const data = new DataTransfer()
  document.activeElement!.dispatchEvent(
    new ClipboardEvent("copy", {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
    })
  )
  return data.getData("text/plain").trim().split(/\r?\n/)
}

test("the page controls move through the rows", async () => {
  await render(<Orders />)
  await expect.element(cell("Product 1")).toBeVisible()
  await expect.element(pagination().getByText("1–20 of 95")).toBeVisible()
  await expect.element(grid()).toHaveAttribute("aria-rowcount", "21")

  await button("Next page").click()
  await expect.element(cell("Product 21")).toBeVisible()
  expect(cell("Product 1").query()).toBeNull()
  await button("Last page").click()
  await expect.element(pagination().getByText("81–95 of 95")).toBeVisible()
  await expect.element(button("Next page")).toBeDisabled()

  await pagination().getByRole("combobox").selectOptions("50")
  await expect.element(pagination().getByText("51–95 of 95")).toBeVisible()
  await expect.element(button("Page 2")).toBeVisible()
  expect(button("Page 3").query()).toBeNull()
})

test("without enablePagination there are no page controls", async () => {
  await render(<Orders enablePagination={false} />)
  await expect.element(cell("Product 1")).toBeVisible()
  expect(pagination().query()).toBeNull()
  await expect.element(grid()).toHaveAttribute("aria-rowcount", "96")
})

test("another page starts at its top", async () => {
  await render(<Orders />)
  await expect.element(cell("Product 1")).toBeVisible()
  scroller().scrollTo({ top: 300 })
  await expect.poll(() => scroller().scrollTop).toBeGreaterThan(200)
  await button("Next page").click()
  await expect.element(cell("Product 21")).toBeVisible()
  expect(scroller().scrollTop).toBe(0)
})

test("ticked rows stay ticked on other pages, and select all ticks every page", async () => {
  await render(<Orders enableRowSelection />)
  const row = (name: RegExp) =>
    grid().getByRole("row", { name }).getByRole("checkbox")
  await row(/Product 2\b/).click()
  await button("Next page").click()
  await row(/Product 22\b/).click()
  await button("Previous page").click()
  await expect.element(row(/Product 2\b/)).toBeChecked()
  await expect.element(row(/Product 3\b/)).not.toBeChecked()

  await grid().getByRole("columnheader").getByRole("checkbox").click()
  await button("Last page").click()
  await expect.element(row(/Product 81\b/)).toBeChecked()
})

test("Shift-click on the tick box of another page ticks the rows between", async () => {
  await render(<Orders enableRowSelection />)
  const row = (name: RegExp) =>
    grid().getByRole("row", { name }).getByRole("checkbox")
  await row(/Product 3\b/).click()
  await button("Next page").click()
  await row(/Product 22\b/).click({ modifiers: ["Shift"] })
  await expect.element(row(/Product 21\b/)).toBeChecked()
  await expect.element(row(/Product 23\b/)).not.toBeChecked()
  await button("Previous page").click()
  await expect.element(row(/Product 4\b/)).toBeChecked()
  await expect.element(row(/Product 2\b/)).not.toBeChecked()
})

test("Shift-click on another page extends the Cell Range, and copy takes it all", async () => {
  await render(<Orders />)
  await cell("Product 3").click()
  await button("Next page").click()
  await cell("Product 22").click({ modifiers: ["Shift"] })
  await expect
    .element(cell("Product 21"))
    .toHaveAttribute("aria-selected", "true")
  await expect.element(cell("Product 22")).toHaveFocus()
  await expect.poll(() => copied()).toHaveLength(20)
  expect(copied()[0]).toBe("Product 3")
  await button("Previous page").click()
  await expect
    .element(cell("Product 4"))
    .toHaveAttribute("aria-selected", "true")
})

test("Shift+Down past the last row goes on to the next page", async () => {
  await render(
    <Orders initialState={{ pagination: { pageIndex: 0, pageSize: 5 } }} />
  )
  await cell("Product 5").click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await expect.element(cell("Product 6")).toBeVisible()
  await expect
    .element(cell("Product 6"))
    .toHaveAttribute("aria-selected", "true")
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await expect
    .element(cell("Product 7"))
    .toHaveAttribute("aria-selected", "true")
  await userEvent.keyboard("{Shift>}{ArrowUp}{ArrowUp}{/Shift}")
  await expect.element(cell("Product 5")).toBeVisible()
})

test("find opens the page of the match", async () => {
  await render(<Orders />)
  await cell("Product 1").click()
  await userEvent.keyboard("{Control>}f{/Control}")
  await userEvent.keyboard("Product 77{Enter}")
  await expect.element(cell("Product 77")).toBeVisible()
  await expect.element(pagination().getByText("61–80 of 95")).toBeVisible()
})

test("controlled pagination follows the page shown", async () => {
  const states: PaginationState[] = []
  function Controlled({ data }: { data: Order[] }) {
    const [state, setState] = useState<PaginationState>({
      pageIndex: 4,
      pageSize: 20,
    })
    states.push(state)
    return (
      <Orders
        data={data}
        initialState={undefined}
        state={{ pagination: state }}
        onPaginationChange={setState}
      />
    )
  }
  const screen = await render(<Controlled data={orders} />)
  await expect.element(cell("Product 81")).toBeVisible()
  await screen.rerender(<Controlled data={orders.slice(0, 30)} />)
  await expect.element(cell("Product 21")).toBeVisible()
  await expect.poll(() => states.at(-1)).toEqual({ pageIndex: 1, pageSize: 20 })
  await grid().getByRole("columnheader", { name: "Quantity" }).click()
  await expect.element(cell("Product 1")).toBeVisible()
  await expect.poll(() => states.at(-1)?.pageIndex).toBe(0)
})

test("the status bar and page controls share one row, and stack when narrow", async () => {
  const tops = () =>
    ["data-grid-status-bar", "data-grid-pagination"].map((slot) => {
      const box = document
        .querySelector(`[data-slot="${slot}"]`)!
        .getBoundingClientRect()
      return Math.round(box.top + box.height / 2)
    })
  const screen = await render(
    <Orders statusBar style={{ height: 300, width: 900 }} />
  )
  await expect.element(cell("Product 1")).toBeVisible()
  expect(Math.abs(tops()[0]! - tops()[1]!)).toBeLessThanOrEqual(1)
  await screen.rerender(
    <Orders statusBar style={{ height: 300, width: 500 }} />
  )
  await expect.poll(() => tops()[1]! - tops()[0]!).toBeGreaterThan(20)
})

const editableColumns = columns.map((column) => ({ ...column, editable: true }))

test("the row being edited stays in view on other pages, and saves there", async () => {
  function Editable() {
    const [data, setData] = useState(orders)
    return (
      <Orders
        data={data}
        columns={editableColumns}
        editMode="row"
        onEditTransaction={(transaction) =>
          setData((old) =>
            applyEditTransactionToRows(old, transaction, (order) => order.id)
          )
        }
      />
    )
  }
  await render(<Editable />)
  await cell("Product 2").dblClick()
  const editor = () => grid().getByRole("textbox").first()
  await editor().fill("Changed")
  // a click there would save the row
  ;(button("Next page").element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  await expect.element(cell("Product 21")).toBeVisible()
  await expect.element(editor()).toHaveValue("Changed")

  scroller().scrollTo({ top: 400 })
  await expect.poll(() => scroller().scrollTop).toBeGreaterThan(300)
  await expect.element(editor()).toBeInViewport()

  await editor().click()
  await expect.element(pagination().getByText("21–40 of 95")).toBeVisible()
  await page.getByRole("button", { name: "Save row", exact: true }).click()
  await expect.element(editor()).not.toBeInTheDocument()
  await expect.element(pagination().getByText("21–40 of 95")).toBeVisible()
  await button("Previous page").click()
  await expect.element(cell("Changed")).toBeVisible()

  await cell("Product 3").dblClick()
  await editor().fill("Also changed")
  await button("Next page").click()
  await expect.element(cell("Product 21")).toBeVisible()
  await expect.element(editor()).not.toBeInTheDocument()
  await button("Previous page").click()
  await expect.element(cell("Also changed")).toBeVisible()
})
