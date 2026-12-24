import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type RowPinningState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, inject, test } from "vitest"
import { render } from "vitest-browser-react"
import type { Locator } from "vitest/browser"

interface Item {
  id: string
  name: string
  rank: number
}

const items: Item[] = Array.from({ length: 1000 }, (_, i) => ({
  id: `r${i + 1}`,
  name: `Item ${i + 1}`,
  rank: i + 1,
}))

const columns: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "rank", header: "Rank", dataType: "number" },
]

const rowNamed = (name: string) => new RegExp(`^${name} `)

test("rows pinned through state stay visible at the top and bottom while the rest scroll", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={columns}
      getRowId={(item) => item.id}
      initialState={{ rowPinning: { top: ["r5"], bottom: ["r900"] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Items" })
  const top = grid.getByRole("row", { name: rowNamed("Item 5") })
  const bottom = grid.getByRole("row", { name: rowNamed("Item 900") })

  await expect.element(top).toBeInViewport()
  await expect.element(bottom).toBeInViewport()

  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = scroller.scrollHeight
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 1000") }))
    .toBeInViewport()
  await expect.element(top).toBeInViewport()
  await expect.element(bottom).toBeInViewport()

  scroller.scrollTop = scroller.scrollHeight / 2
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 1000") }))
    .not.toBeInTheDocument()
  await expect.element(top).toBeInViewport()
  await expect.element(bottom).toBeInViewport()
})

test("row positions for assistive technology run top rows, then scrolling rows, then bottom rows", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={columns}
      getRowId={(item) => item.id}
      initialState={{ rowPinning: { top: ["r5", "r2"], bottom: ["r900"] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Items" })
  const ariaRowIndex = (name: string) =>
    grid.getByRole("row", { name: rowNamed(name) })

  await expect.element(grid).toHaveAttribute("aria-rowcount", "1001")
  await expect
    .element(ariaRowIndex("Item 5"))
    .toHaveAttribute("aria-rowindex", "2")
  await expect
    .element(ariaRowIndex("Item 2"))
    .toHaveAttribute("aria-rowindex", "3")
  await expect
    .element(ariaRowIndex("Item 1"))
    .toHaveAttribute("aria-rowindex", "4")
  await expect
    .element(ariaRowIndex("Item 3"))
    .toHaveAttribute("aria-rowindex", "5")
  await expect
    .element(ariaRowIndex("Item 900"))
    .toHaveAttribute("aria-rowindex", "1001")

  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = scroller.scrollHeight
  await expect
    .element(ariaRowIndex("Item 1000"))
    .toHaveAttribute("aria-rowindex", "1000")
})

interface Wide {
  id: string
  [column: string]: string
}

const wideColumns: DataGridColumnDef<Wide>[] = Array.from(
  { length: 40 },
  (_, c) => ({
    id: `c${c + 1}`,
    accessorFn: (row: Wide) => row[`c${c + 1}`],
    header: `Column ${c + 1}`,
  })
)
const wideRows: Wide[] = Array.from({ length: 200 }, (_, r) => {
  const row: Wide = { id: `w${r + 1}` }
  for (let c = 1; c <= 40; c++) row[`c${c}`] = `R${r + 1}C${c}`
  return row
})

test("pinned rows scroll sideways with the columns and line up with them", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Wide"
      data={wideRows}
      columns={wideColumns}
      getRowId={(row) => row.id}
      initialState={{ rowPinning: { top: ["w7"], bottom: ["w150"] } }}
      style={{ height: 300, width: 500 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Wide" })
  const scroller = grid.element() as HTMLElement
  scroller.scrollLeft = scroller.scrollWidth
  scroller.scrollTop = scroller.scrollHeight / 2

  const header = grid.getByRole("columnheader", { name: "Column 40" })
  const top = grid.getByRole("gridcell", { name: "R7C40" })
  const bottom = grid.getByRole("gridcell", { name: "R150C40" })
  await expect.element(header).toBeInViewport()
  await expect.element(top).toBeInViewport()
  await expect.element(bottom).toBeInViewport()

  const left = (cell: { element: () => Element }) =>
    cell.element().getBoundingClientRect().left
  expect(left(top)).toBe(left(header))
  expect(left(bottom)).toBe(left(header))
  const headerBox = header.element().getBoundingClientRect()
  expect(top.element().getBoundingClientRect().top).toBe(headerBox.bottom)
  expect(bottom.element().getBoundingClientRect().bottom).toBe(
    scroller.getBoundingClientRect().top +
      scroller.clientTop +
      scroller.clientHeight
  )
})

const pinColumns: DataGridColumnDef<Item>[] = [
  ...columns,
  {
    id: "pin",
    header: "Pin",
    cell: ({ row }) => (
      <>
        <button onClick={() => row.pin("top")}>
          Pin {row.original.name} top
        </button>
        <button onClick={() => row.pin("bottom")}>
          Pin {row.original.name} bottom
        </button>
        <button onClick={() => row.pin(false)}>
          Unpin {row.original.name}
        </button>
      </>
    ),
  },
]

function ControlledPinning({ seen }: { seen: RowPinningState[] }) {
  const [rowPinning, setRowPinning] = useState<RowPinningState>({
    top: [],
    bottom: [],
  })
  return (
    <DataGrid
      aria-label="Items"
      data={items}
      columns={pinColumns}
      getRowId={(item) => item.id}
      state={{ rowPinning }}
      onRowPinningChange={(updater) =>
        setRowPinning((old) => {
          const next = functionalUpdate(updater, old)
          seen.push(next)
          return next
        })
      }
      style={{ height: 300, width: 600 }}
    />
  )
}

test("rows pinned from code reach the consumer's state and move to the pinned area", async () => {
  const seen: RowPinningState[] = []
  const screen = await render(<ControlledPinning seen={seen} />)
  const grid = screen.getByRole("grid", { name: "Items" })

  await grid.getByRole("button", { name: "Pin Item 3 top" }).click()
  await grid.getByRole("button", { name: "Pin Item 4 bottom" }).click()
  expect(seen.at(-1)).toEqual({ top: ["r3"], bottom: ["r4"] })
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 3") }))
    .toHaveAttribute("aria-rowindex", "2")
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 4") }))
    .toHaveAttribute("aria-rowindex", "1001")

  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = scroller.scrollHeight
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 1000") }))
    .toBeInViewport()
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 3") }))
    .toBeInViewport()

  await grid.getByRole("button", { name: "Unpin Item 3" }).click()
  expect(seen.at(-1)).toEqual({ top: [], bottom: ["r4"] })
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 3") }))
    .not.toBeInTheDocument()
})

const firstCells = (grid: Locator) =>
  grid
    .getByRole("row")
    .elements()
    .filter((row) => row.querySelector('[role="gridcell"]'))
    .sort(
      (a, b) =>
        Number(a.getAttribute("aria-rowindex")) -
        Number(b.getAttribute("aria-rowindex"))
    )
    .map((row) => row.querySelector('[role="gridcell"]')?.textContent)

test("sorting reorders only the scrolling rows; pinned rows keep their place and order", async () => {
  const fruit = ["Cherry", "Apple", "Fig", "Banana", "Elder", "Date"].map(
    (name, i) => ({ id: `f${i + 1}`, name, rank: i + 1 })
  )
  const screen = await render(
    <DataGrid
      aria-label="Fruit"
      data={fruit}
      columns={columns}
      getRowId={(item) => item.id}
      initialState={{ rowPinning: { top: ["f3", "f1"], bottom: ["f2"] } }}
      style={{ height: 400, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Fruit" })

  await grid.getByRole("button", { name: "Name" }).click()
  await expect
    .poll(() => firstCells(grid))
    .toEqual(["Fig", "Cherry", "Banana", "Date", "Elder", "Apple"])
  await grid.getByRole("button", { name: "Name" }).click()
  await expect
    .poll(() => firstCells(grid))
    .toEqual(["Fig", "Cherry", "Elder", "Date", "Banana", "Apple"])
})

const box = (locator: Locator) => locator.element().getBoundingClientRect()

test("pinned rows take their height from rowHeight and the scrolling rows start below them", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={columns}
      getRowId={(item) => item.id}
      rowHeight={(row) => (row.id === "r5" ? 80 : 30)}
      initialState={{ rowPinning: { top: ["r5"], bottom: ["r900"] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Items" })
  const top = grid.getByRole("row", { name: rowNamed("Item 5") })
  const first = grid.getByRole("row", { name: rowNamed("Item 1") })
  const bottom = grid.getByRole("row", { name: rowNamed("Item 900") })
  await expect.element(first).toBeInViewport()

  expect(box(top).height).toBe(80)
  expect(box(bottom).height).toBe(30)
  expect(box(first).top).toBe(box(top).bottom)
  const scroller = grid.element() as HTMLElement
  expect(box(bottom).bottom).toBe(
    scroller.getBoundingClientRect().top +
      scroller.clientTop +
      scroller.clientHeight
  )
})

test("measured pinned rows grow to fit wrapping text and the scrolling rows follow", async () => {
  const notes = [
    { id: "n1", name: "Short", rank: 1 },
    {
      id: "n2",
      name: "This note is long enough to wrap over several lines in a narrow column",
      rank: 2,
    },
    { id: "n3", name: "Last", rank: 3 },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Notes"
      data={notes}
      columns={[
        { accessorKey: "name", header: "Name", size: 160, wrapText: true },
        { accessorKey: "rank", header: "Rank", dataType: "number" },
      ]}
      getRowId={(note) => note.id}
      rowHeight="auto"
      initialState={{ rowPinning: { top: ["n2"], bottom: [] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Notes" })
  const pinned = grid.getByRole("row", { name: /^This note is long/ })
  const first = grid.getByRole("row", { name: rowNamed("Short") })
  await expect.element(first).toBeVisible()

  await expect.poll(() => box(pinned).height).toBeGreaterThan(40)
  await expect.poll(() => box(first).top).toBe(box(pinned).bottom)
})

test("while loading, pinned rows give way to the Loading Skeleton", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Items"
      data={items}
      columns={columns}
      getRowId={(item) => item.id}
      loading
      initialState={{ rowPinning: { top: ["r5"], bottom: ["r900"] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Items" })
  await expect.element(grid).toHaveAttribute("aria-busy", "true")
  await expect
    .element(grid.getByRole("row", { name: rowNamed("Item 5") }))
    .not.toBeInTheDocument()
  expect(
    grid.element().querySelector('[data-slot="data-grid-pinned-rows"]')
  ).toBeNull()
})

interface Order {
  id: string
  product: string
  quantity: number
  price: number
  discount: number
  status: string
}

const orders: Order[] = Array.from({ length: 100_000 }, (_, i) => ({
  id: `o${i + 1}`,
  product: `Product ${i + 1}`,
  quantity: i % 500,
  price: (i % 1000) + 0.5,
  discount: (i % 50) / 100,
  status: ["Pending", "Shipped", "Delivered"][i % 3]!,
}))

const orderColumns: DataGridColumnDef<Order>[] = [
  {
    id: "pin",
    header: "Pin",
    size: 240,
    cell: ({ row }) => (
      <>
        <button onClick={() => row.pin("top")}>Pin {row.id} top</button>{" "}
        <button onClick={() => row.pin("bottom")}>Pin {row.id} bottom</button>
      </>
    ),
  },
  { accessorKey: "id", header: "Order", size: 110 },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
  { accessorKey: "discount", header: "Discount", dataType: "percent" },
  { accessorKey: "status", header: "Status" },
]

function PinnedOrders() {
  const [rowPinning, setRowPinning] = useState<RowPinningState>({
    top: ["o1", "o2"],
    bottom: ["o100000"],
  })
  return (
    <>
      <button onClick={() => setRowPinning({ top: [], bottom: [] })}>
        Unpin all
      </button>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={orderColumns}
        getRowId={(order) => order.id}
        state={{ rowPinning }}
        onRowPinningChange={(updater) =>
          setRowPinning((old) => functionalUpdate(updater, old))
        }
        style={{ height: 500, width: 1220 }}
      />
    </>
  )
}

const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))

const orderRow = (id: string) =>
  new RegExp(`^Pin ${id} top Pin ${id} bottom ${id} `)

test("scrolling a large grid with pinned rows stays responsive and keeps drawing rows", async () => {
  const screen = await render(<PinnedOrders />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  await grid.getByRole("button", { name: "Pin o5 top" }).click()
  await expect
    .element(grid.getByRole("row", { name: orderRow("o5") }))
    .toHaveAttribute("aria-rowindex", "4")

  const scroller = grid.element() as HTMLElement
  const rowHeight = box(grid.getByRole("row", { name: orderRow("o1") })).height
  const times: number[] = []
  for (let step = 1; step <= 5; step++) {
    const started = performance.now()
    scroller.scrollTop = step * 3000
    await nextFrame()
    await nextFrame()
    times.push(performance.now() - started)
    const first = Math.floor((step * 3000) / rowHeight) + 5
    await expect
      .element(grid.getByRole("row", { name: orderRow(`o${first}`) }))
      .toBeInViewport()
  }
  // the median: a freeze slows every step, a busy machine only one
  expect(times.sort((a, b) => a - b)[2]).toBeLessThan(250)
  await expect
    .element(grid.getByRole("row", { name: orderRow("o5") }))
    .toBeInViewport()
  await expect
    .element(grid.getByRole("row", { name: orderRow("o100000") }))
    .toBeInViewport()
})

test("pinning to both sides and unpinning all in a large grid stays responsive", async () => {
  // CI runners are slower
  const limit = inject("ci") ? 4000 : 1000
  const screen = await render(<PinnedOrders />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  const press = async (name: string) => {
    const button = screen.getByRole("button", { name, exact: true })
    await expect.element(button).toBeVisible()
    const started = performance.now()
    ;(button.element() as HTMLElement).click()
    // passive effects run after paint, so wait past them too
    await nextFrame()
    await new Promise((resolve) => setTimeout(resolve))
    await nextFrame()
    expect(performance.now() - started).toBeLessThan(limit)
  }
  for (let round = 0; round < 2; round++) {
    await press("Unpin all")
    await press("Pin o5 top")
    await press("Pin o6 top")
    await press("Pin o8 bottom")
    await press("Pin o9 bottom")
    await expect
      .element(grid.getByRole("row", { name: orderRow("o9") }))
      .toHaveAttribute("aria-rowindex", "100001")
  }
  await press("Unpin all")
  await expect
    .element(grid.getByRole("row", { name: orderRow("o5") }))
    .toHaveAttribute("aria-rowindex", "6")
}, 60_000)
