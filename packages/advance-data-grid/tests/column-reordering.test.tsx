import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { beforeEach, expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
  price: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3, price: 20 },
  { id: "b", product: "Quiet Chair", quantity: 12, price: 80 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "number" },
]

// a target outside the window makes a keyboard drag scroll the page first
beforeEach(async () => {
  await page.viewport(1000, 700)
})

async function renderOrders(
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>> = {}
) {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 700 }}
      {...props}
    />
  )
  return { screen, grid: screen.getByRole("grid", { name: "Orders" }) }
}

async function moveWithKeyboard(header: Locator, arrow: string) {
  ;(header.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard(`{${arrow}}`)
  await userEvent.keyboard("{ }")
}

function headerNames(grid: Locator) {
  return grid
    .getByRole("columnheader")
    .elements()
    .map((header) => header.textContent)
}

// where the headers and a row's cells show now, left to right (moving columns glide there)
function shownOrder(grid: Locator) {
  const byLeft = (elements: Element[]) =>
    elements
      .map((element) => ({
        left: Math.round(element.getBoundingClientRect().left),
        text: element.textContent,
      }))
      .sort((a, b) => a.left - b.left)
  const cells = grid.getByRole("row").nth(1).getByRole("gridcell").elements()
  return {
    headers: byLeft(grid.getByRole("columnheader").elements()).map(
      (item) => item.text
    ),
    cellLefts: byLeft(cells).map((item) => item.left),
    headerLefts: byLeft(grid.getByRole("columnheader").elements()).map(
      (item) => item.left
    ),
  }
}

test("a header can be moved from the keyboard and the grid redraws in the new order", async () => {
  const { grid } = await renderOrders()

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Product" }),
    "ArrowRight"
  )

  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Quantity", "Product", "Price"])
  await expect
    .element(grid.getByRole("row", { name: /Quiet Chair/ }))
    .toHaveTextContent("12Quiet Chair80")
  await expect
    .poll(() =>
      [...document.querySelectorAll("[role=status]")].map(
        (status) => status.textContent
      )
    )
    .toContain("Column Product moved to position 2 of 3.")
  await expect
    .element(grid)
    .toHaveAccessibleDescription(/To move a column, focus its header/)
})

test("dragging a header with the pointer shows where it will drop and moves it there", async () => {
  const { grid } = await renderOrders()
  const product = grid.getByRole("columnheader", { name: "Product" })
  const quantity = grid.getByRole("columnheader", { name: "Quantity" })
  const price = grid.getByRole("columnheader", { name: "Price" })

  // Product steps aside mid-drag; the drop happens where it was
  const gridRect = grid.element().getBoundingClientRect()
  const productRect = product.element().getBoundingClientRect()
  const dropPoint = {
    x: productRect.left + 10 - gridRect.left,
    y: productRect.top + 10 - gridRect.top,
  }

  await userEvent.pointer([{ target: price, keys: "[MouseLeft>]" }])
  await userEvent.pointer([{ target: quantity }])
  await userEvent.pointer([{ target: grid, coords: dropPoint }])

  await expect.element(product).toHaveAttribute("data-drop-position", "before")
  await expect.element(quantity).not.toHaveAttribute("data-drop-position")
  // before the drop, headers and cells already show the order it would make
  await expect
    .poll(() => shownOrder(grid).headers)
    .toEqual(["Price", "Product", "Quantity"])
  await expect
    .poll(() => shownOrder(grid).cellLefts)
    .toEqual(shownOrder(grid).headerLefts)
  expect(headerNames(grid)).toEqual(["Product", "Quantity", "Price"])

  await userEvent.pointer([
    { target: grid, coords: dropPoint, keys: "[/MouseLeft]" },
  ])

  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Price", "Product", "Quantity"])
  await expect.element(product).not.toHaveAttribute("data-drop-position")
})

test("column order and visibility can be controlled by the consumer", async () => {
  const orderChanges: string[][] = []
  function Host() {
    const [columnOrder, setColumnOrder] = useState<string[]>([])
    const [columnVisibility, setColumnVisibility] = useState<
      Record<string, boolean>
    >({})
    return (
      <>
        <button onClick={() => setColumnVisibility({ price: false })}>
          Hide price
        </button>
        <button
          onClick={() => setColumnOrder(["price", "quantity", "product"])}
        >
          Reverse
        </button>
        <DataGrid
          aria-label="Orders"
          data={orders}
          columns={columns}
          getRowId={(order) => order.id}
          style={{ height: 300, width: 700 }}
          state={{ columnOrder, columnVisibility }}
          onColumnOrderChange={(updater) =>
            setColumnOrder((old) => {
              const next =
                typeof updater === "function" ? updater(old) : updater
              orderChanges.push(next)
              return next
            })
          }
          onColumnVisibilityChange={setColumnVisibility}
        />
      </>
    )
  }
  const screen = await render(<Host />)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Product" }),
    "ArrowRight"
  )
  await expect
    .poll(() => orderChanges)
    .toEqual([["quantity", "product", "price"]])
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Quantity", "Product", "Price"])

  await screen.getByRole("button", { name: "Reverse" }).click()
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Price", "Quantity", "Product"])

  await screen.getByRole("button", { name: "Hide price" }).click()
  await expect.poll(() => headerNames(grid)).toEqual(["Quantity", "Product"])
  await expect.element(grid).toHaveAttribute("aria-colcount", "2")
  await expect
    .element(grid.getByRole("row", { name: /Quiet Chair/ }))
    .toHaveTextContent("12Quiet Chair")
})

test("columns start hidden from initial state and can be shown, hidden and moved through code", async () => {
  function CodeDrivenGrid() {
    const grid = useDataGrid({
      data: orders,
      columns,
      getRowId: (order) => order.id,
      initialState: { columnVisibility: { quantity: false } },
    })
    return (
      <>
        <button onClick={() => grid.getColumn("quantity")?.toggleVisibility()}>
          Toggle quantity
        </button>
        <button onClick={() => grid.moveColumn("price", 0)}>Price first</button>
        <DataGridRoot
          grid={grid}
          aria-label="Orders"
          style={{ height: 300, width: 700 }}
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<CodeDrivenGrid />)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect.poll(() => headerNames(grid)).toEqual(["Product", "Price"])

  await screen.getByRole("button", { name: "Toggle quantity" }).click()
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Product", "Quantity", "Price"])

  await screen.getByRole("button", { name: "Price first" }).click()
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Price", "Product", "Quantity"])
  await expect
    .element(grid.getByRole("row", { name: /Red Lamp/ }))
    .toHaveTextContent("20Red Lamp3")

  await screen.getByRole("button", { name: "Toggle quantity" }).click()
  await expect.poll(() => headerNames(grid)).toEqual(["Price", "Product"])
})

test("a locked column can't be moved and keeps its place when others move", async () => {
  function LockedGrid() {
    const grid = useDataGrid({
      data: orders,
      columns: [
        { ...columns[0]!, enableReordering: false },
        columns[1]!,
        columns[2]!,
      ],
      getRowId: (order) => order.id,
    })
    return (
      <>
        <button onClick={() => grid.moveColumn("price", 0)}>Price first</button>
        <DataGridRoot
          grid={grid}
          aria-label="Orders"
          style={{ height: 300, width: 700 }}
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<LockedGrid />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  const product = grid.getByRole("columnheader", { name: "Product" })

  await expect.element(product).not.toHaveAttribute("tabindex", "0")
  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Quantity" }),
    "ArrowLeft"
  )
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Product", "Quantity", "Price"])

  await screen.getByRole("button", { name: "Price first" }).click()
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Product", "Price", "Quantity"])
})

test("reordering can be turned off for the whole grid", async () => {
  const { grid } = await renderOrders({ enableColumnReordering: false })

  for (const header of grid.getByRole("columnheader").elements()) {
    expect(header.getAttribute("tabindex")).not.toBe("0")
  }
  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Price" }),
    "ArrowLeft"
  )
  expect(headerNames(grid)).toEqual(["Product", "Quantity", "Price"])
})

test("pinned columns move within their pinned area and other columns can't drop into it", async () => {
  const { grid } = await renderOrders({
    initialState: {
      columnPinning: { start: ["product", "quantity"], end: [] },
    },
  })

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Price" }),
    "ArrowLeft"
  )
  expect(headerNames(grid)).toEqual(["Product", "Quantity", "Price"])

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Quantity" }),
    "ArrowLeft"
  )
  await expect
    .poll(() => headerNames(grid))
    .toEqual(["Quantity", "Product", "Price"])
})
