import {
  DataGrid,
  functionalUpdate,
  type DataGridColumnDef,
  type DataGridOptions,
  type SortingState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { render } from "vitest-browser-react"
import { userEvent, type Locator } from "vitest/browser"

interface Order {
  id: string
  product: string
  region: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Lamp", region: "North", quantity: 3 },
  { id: "b", product: "Chair", region: "South", quantity: 12 },
  { id: "c", product: "Desk", region: "North", quantity: 7 },
  { id: "d", product: "Bench", region: "South", quantity: 3 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "region", header: "Region" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

// First-column text of each body row, in aria-rowindex order.
function firstColumn(grid: Locator) {
  return grid
    .getByRole("row")
    .elements()
    .filter((row) => row.querySelector('[role="gridcell"]'))
    .sort(
      (a, b) =>
        Number(a.getAttribute("aria-rowindex")) -
        Number(b.getAttribute("aria-rowindex"))
    )
    .map((row) => row.querySelector('[role="gridcell"]')?.textContent)
}

function renderOrders(
  options: Partial<DataGridOptions<Order>> = {},
  received: SortingState[] = []
) {
  function Orders() {
    const [sorting, setSorting] = useState<SortingState>([])
    return (
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300, width: 600 }}
        {...options}
        state={{ sorting }}
        onSortingChange={(updater) => {
          const next = functionalUpdate(updater, sorting)
          received.push(next)
          setSorting(next)
        }}
      />
    )
  }
  return render(<Orders />)
}

function sortButton(grid: Locator, name: string) {
  return grid.getByRole("button", { name })
}

test.each(["ControlOrMeta", "Shift"] as const)(
  "%s-click adds a column to the sort and cycles its direction",
  async (modifier) => {
    const received: SortingState[] = []
    const screen = await renderOrders({}, received)
    const grid = screen.getByRole("grid", { name: "Orders" })

    await sortButton(grid, "Region").click()
    await sortButton(grid, "Quantity").click({ modifiers: [modifier] })
    expect(received.at(-1)).toEqual([
      { id: "region", desc: false },
      { id: "quantity", desc: false },
    ])
    await expect
      .poll(() => firstColumn(grid))
      .toEqual(["Lamp", "Desk", "Bench", "Chair"])

    await sortButton(grid, "Quantity").click({ modifiers: [modifier] })
    expect(received.at(-1)).toEqual([
      { id: "region", desc: false },
      { id: "quantity", desc: true },
    ])

    await sortButton(grid, "Quantity").click({ modifiers: [modifier] })
    expect(received.at(-1)).toEqual([{ id: "region", desc: false }])
  }
)

test.each([
  { multiSortModifier: "shift", adds: ["Shift"], replaces: ["ControlOrMeta"] },
  { multiSortModifier: "ctrl", adds: ["ControlOrMeta"], replaces: ["Shift"] },
  {
    multiSortModifier: "either",
    adds: ["Shift", "ControlOrMeta"],
    replaces: [],
  },
  { multiSortModifier: "none", adds: [], replaces: ["Shift", "ControlOrMeta"] },
] as const)(
  'multiSortModifier "$multiSortModifier" picks which keys add to the sort',
  async ({ multiSortModifier, adds, replaces }) => {
    for (const modifier of [...adds, ...replaces]) {
      const received: SortingState[] = []
      const screen = await renderOrders({ multiSortModifier }, received)
      const grid = screen.getByRole("grid", { name: "Orders" })
      await sortButton(grid, "Region").click()
      await sortButton(grid, "Quantity").click({ modifiers: [modifier] })
      expect(received.at(-1), modifier).toEqual(
        (adds as readonly string[]).includes(modifier)
          ? [
              { id: "region", desc: false },
              { id: "quantity", desc: false },
            ]
          : [{ id: "quantity", desc: false }]
      )
      await screen.unmount()
    }
  }
)

test("maxMultiSortColCount keeps the newest sort columns", async () => {
  const received: SortingState[] = []
  const screen = await renderOrders({ maxMultiSortColCount: 2 }, received)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await sortButton(grid, "Product").click()
  await sortButton(grid, "Region").click({ modifiers: ["Shift"] })
  await sortButton(grid, "Quantity").click({ modifiers: ["Shift"] })
  expect(received.at(-1)).toEqual([
    { id: "region", desc: false },
    { id: "quantity", desc: false },
  ])
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .not.toHaveAttribute("aria-sort")
})

test.each(["Shift", "ControlOrMeta"])(
  "Enter on a focused header sorts, and %s+Enter adds to the sort",
  async (modifier) => {
    const received: SortingState[] = []
    const screen = await renderOrders({}, received)
    const grid = screen.getByRole("grid", { name: "Orders" })

    sortButton(grid, "Region").element().focus()
    await userEvent.keyboard("{Enter}")
    expect(received).toEqual([[{ id: "region", desc: false }]])

    sortButton(grid, "Quantity").element().focus()
    await userEvent.keyboard(`{${modifier}>}{Enter}{/${modifier}}`)
    expect(received.at(-1)).toEqual([
      { id: "region", desc: false },
      { id: "quantity", desc: false },
    ])
    expect(received).toHaveLength(2)

    await userEvent.keyboard("{Enter}")
    expect(received.at(-1)).toEqual([{ id: "quantity", desc: true }])
  }
)

// Text of every live status region on the page.
function statusMessages() {
  return [...document.querySelectorAll("[role=status]")].map(
    (status) => status.textContent
  )
}

test("sort changes are announced to assistive technology", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect.element(sortButton(grid, "Region")).toBeVisible()
  expect(statusMessages().filter(Boolean)).toEqual([])

  await sortButton(grid, "Region").click()
  await expect.poll(statusMessages).toContain("Sorted by Region ascending")
  await sortButton(grid, "Quantity").click({ modifiers: ["Shift"] })
  await sortButton(grid, "Quantity").click({ modifiers: ["Shift"] })
  await expect
    .poll(statusMessages)
    .toContain("Sorted by Region ascending, then Quantity descending")
  await sortButton(grid, "Region").click()
  await sortButton(grid, "Region").click()
  await expect.poll(statusMessages).toContain("Sort removed")
})
