import {
  applyRowMove,
  DataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { afterEach, expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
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
  { id: "c", product: "Blue Desk", quantity: 1, price: 150 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", enableSorting: true },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "number" },
]

function renderHost(
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>> = {}
) {
  function Host() {
    const [rows, setRows] = useState(orders)
    return (
      <DataGrid
        aria-label="Orders"
        data={rows}
        columns={columns}
        getRowId={(order) => order.id}
        defaultColumn={{ size: 100 }}
        onRowMove={(move) => setRows((old) => applyRowMove(old, move))}
        style={{ height: 260, width: 380 }}
        {...props}
      />
    )
  }
  return render(<Host />).then((screen) => ({
    screen,
    grid: screen.getByRole("grid", { name: "Orders" }),
  }))
}

// dnd-kit swallows clicks for 50ms after a drag; animations settle in ~220ms
afterEach(() => new Promise((resolve) => setTimeout(resolve, 300)))

const rowsOf = (grid: Locator) =>
  [
    ...grid
      .element()
      .querySelectorAll<HTMLElement>('[data-slot="data-grid-row"]'),
  ].filter((row) => !row.closest('[data-slot="data-grid-drag-preview"]'))

// product names top to bottom where the rows show now
function shownProducts(grid: Locator) {
  return rowsOf(grid)
    .map((row) => ({
      top: Math.round(row.getBoundingClientRect().top),
      product: row.querySelector('[data-column-id="product"]')?.textContent,
    }))
    .sort((a, b) => a.top - b.top)
    .map((row) => row.product)
}

function shownHeaders(grid: Locator) {
  return grid
    .getByRole("columnheader")
    .elements()
    .map((header) => ({
      left: Math.round(header.getBoundingClientRect().left),
      name: header.textContent,
    }))
    .sort((a, b) => a.left - b.left)
    .map((header) => header.name)
}

const animations = (grid: Locator) =>
  grid.element().getAnimations({ subtree: true }).length

test("while a row is moved from the keyboard the other rows already show the order it would make, and Escape puts them back", async () => {
  const { grid } = await renderHost({ enableRowDragging: true })
  ;(
    grid
      .getByRole("button", { name: "Move row Red Lamp" })
      .element() as HTMLElement
  ).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowDown}")
  await userEvent.keyboard("{ArrowDown}")

  await expect
    .poll(() => shownProducts(grid))
    .toEqual(["Quiet Chair", "Blue Desk", "Red Lamp"])

  await userEvent.keyboard("{Escape}")

  await expect
    .poll(() => shownProducts(grid))
    .toEqual(["Red Lamp", "Quiet Chair", "Blue Desk"])
  await expect.poll(() => animations(grid)).toBe(0)
})

test("a dropped row stays where the drag showed it", async () => {
  const { grid } = await renderHost({ enableRowDragging: true })
  ;(
    grid
      .getByRole("button", { name: "Move row Blue Desk" })
      .element() as HTMLElement
  ).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await expect
    .poll(() => shownProducts(grid))
    .toEqual(["Red Lamp", "Blue Desk", "Quiet Chair"])
  await expect.poll(() => animations(grid)).toBe(0)
  const tops = () =>
    rowsOf(grid).map((row) => ({
      id: row.querySelector('[data-column-id="product"]')?.textContent,
      top: Math.round(row.getBoundingClientRect().top),
    }))
  const before = tops().sort((a, b) => a.top - b.top)

  await userEvent.keyboard("{ }")

  await expect
    .poll(() => grid.getByRole("row").nth(3).element().textContent)
    .toContain("Quiet Chair")
  expect(tops().sort((a, b) => a.top - b.top)).toEqual(before)
})

test("the row drag preview shows the whole row at the grid's column widths", async () => {
  const { grid } = await renderHost({ enableRowDragging: true })
  ;(
    grid
      .getByRole("button", { name: "Move row Quiet Chair" })
      .element() as HTMLElement
  ).focus()
  await userEvent.keyboard("{ }")

  const preview = () =>
    document.querySelector<HTMLElement>('[data-slot="data-grid-drag-preview"]')
  await expect.poll(() => preview()).not.toBeNull()
  const cells = [
    ...preview()!.querySelectorAll<HTMLElement>(
      '[data-slot="data-grid-drag-preview-cell"]'
    ),
  ]
  expect(cells.map((cell) => cell.textContent)).toEqual([
    "Quiet Chair",
    "12",
    "80",
  ])
  const gridCells = grid
    .getByRole("row", { name: /Quiet Chair/ })
    .getByRole("gridcell")
    .elements()
    .slice(1)
  expect(cells.map((cell) => cell.getBoundingClientRect().width)).toEqual(
    gridCells.map((cell) => cell.getBoundingClientRect().width)
  )
  expect(
    cells.map((cell) => Math.round(cell.getBoundingClientRect().left))
  ).toEqual(
    gridCells.map((cell) => Math.round(cell.getBoundingClientRect().left))
  )

  await userEvent.keyboard("{Escape}")
})

test("while a column is moved from the keyboard, headers and cells already show the order it would make", async () => {
  const { grid } = await renderHost()
  ;(
    grid.getByRole("columnheader", { name: "Product" }).element() as HTMLElement
  ).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowRight}")

  await expect
    .poll(() => shownHeaders(grid))
    .toEqual(["Quantity", "Product", "Price"])
  const productHeader = grid
    .getByRole("columnheader", { name: "Product" })
    .element()
    .getBoundingClientRect().left
  const productCell = grid
    .getByRole("gridcell", { name: "Red Lamp" })
    .element()
    .getBoundingClientRect().left
  expect(Math.round(productCell)).toBe(Math.round(productHeader))

  await userEvent.keyboard("{ }")
  await expect
    .poll(() =>
      grid
        .getByRole("columnheader")
        .elements()
        .map((header) => header.textContent)
    )
    .toEqual(["Quantity", "Product", "Price"])
  expect(shownHeaders(grid)).toEqual(["Quantity", "Product", "Price"])
})

function renderReversible(animate?: boolean) {
  function Host() {
    const [rows, setRows] = useState(orders)
    return (
      <>
        <button onClick={() => setRows((old) => [...old].reverse())}>
          Reverse
        </button>
        <DataGrid
          aria-label="Orders"
          data={rows}
          columns={columns}
          getRowId={(order) => order.id}
          animate={animate}
          style={{ height: 260, width: 380 }}
        />
      </>
    )
  }
  return render(<Host />).then((screen) => ({
    grid: screen.getByRole("grid", { name: "Orders" }),
    reverse: screen.getByRole("button", { name: "Reverse" }),
  }))
}

test("sorted rows jump straight to their places, and later row changes still glide", async () => {
  const { grid, reverse } = await renderReversible()
  await new Promise((resolve) => setTimeout(resolve, 50))
  const product = grid.getByRole("button", { name: "Product" })
  for (const order of [
    ["Blue Desk", "Quiet Chair", "Red Lamp"],
    ["Red Lamp", "Quiet Chair", "Blue Desk"],
    ["Red Lamp", "Quiet Chair", "Blue Desk"],
  ]) {
    await product.click()
    expect(animations(grid)).toBe(0)
    expect(shownProducts(grid)).toEqual(order)
  }

  await reverse.click()
  expect(animations(grid)).toBeGreaterThan(0)
  await expect
    .poll(() => shownProducts(grid))
    .toEqual(["Blue Desk", "Quiet Chair", "Red Lamp"])
  await expect.poll(() => animations(grid)).toBe(0)
})

test("with animate={false} rows jump straight to their new places", async () => {
  const { grid, reverse } = await renderReversible(false)
  await new Promise((resolve) => setTimeout(resolve, 50))
  await reverse.click()
  expect(animations(grid)).toBe(0)
  expect(shownProducts(grid)).toEqual(["Blue Desk", "Quiet Chair", "Red Lamp"])
})
