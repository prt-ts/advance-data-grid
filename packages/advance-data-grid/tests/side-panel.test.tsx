import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  functionalUpdate,
  type ColumnFiltersState,
  type ColumnVisibilityState,
} from "@tanstack/react-table"
import { useEffect, useState } from "react"
import { beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import { getTabbables } from "@/shared/tabbable"

import "./host-theme.css"

interface Order {
  id: string
  product: string
  quantity: number
  price: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3, price: 20 },
  { id: "b", product: "Quiet Chair", quantity: 12, price: 80 },
  { id: "c", product: "Blue Lamp", quantity: 7, price: 35 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  { accessorKey: "price", header: "Price", dataType: "number" },
]

// Room for the grid beside an open panel.
beforeEach(async () => {
  await page.viewport(1000, 700)
})

async function renderOrders(
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>> = {}
) {
  return render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 300 }}
      sidePanel
      {...props}
    />
  )
}

test("the side panel opens and closes from the keyboard", async () => {
  await renderOrders()
  const columnsButton = page.getByRole("button", { name: "Columns" })
  await expect.element(columnsButton).toHaveAttribute("aria-expanded", "false")
  expect(page.getByRole("region", { name: "Columns" }).query()).toBeNull()

  columnsButton.element().focus()
  await userEvent.keyboard("{Enter}")
  const panel = page.getByRole("region", { name: "Columns" })
  await expect.element(panel).toBeVisible()
  await expect.element(columnsButton).toHaveAttribute("aria-expanded", "true")

  await panel.getByRole("searchbox", { name: "Search columns" }).click()
  await userEvent.keyboard("{Escape}")
  expect(page.getByRole("region", { name: "Columns" }).query()).toBeNull()
  await expect.element(columnsButton).toHaveFocus()

  await userEvent.keyboard("{Enter}")
  await expect.element(panel).toBeVisible()
  await columnsButton.click()
  expect(page.getByRole("region", { name: "Columns" }).query()).toBeNull()
})

function headerNames() {
  const grid = page.getByRole("grid", { name: "Orders" }).element()
  return Array.from(
    grid.querySelectorAll('[role="columnheader"]'),
    (header) => header.textContent
  )
}

async function openColumnsPanel() {
  await page.getByRole("button", { name: "Columns" }).click()
  const panel = page.getByRole("region", { name: "Columns" })
  await expect.element(panel).toBeVisible()
  return panel
}

test("the columns panel hides and shows columns, in sync with the grid", async () => {
  const visibility: ColumnVisibilityState[] = []
  function Orders() {
    const [state, setState] = useState<ColumnVisibilityState>({})
    return (
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300 }}
        sidePanel
        state={{ columnVisibility: state }}
        onColumnVisibilityChange={(updater) => {
          const next = functionalUpdate(updater, state)
          visibility.push(next)
          setState(next)
        }}
      />
    )
  }
  await render(<Orders />)
  const panel = await openColumnsPanel()
  const quantity = panel.getByRole("checkbox", { name: "Quantity" })
  await expect.element(quantity).toBeChecked()

  await quantity.click()
  await expect.element(quantity).not.toBeChecked()
  expect(headerNames()).toEqual(["Product", "Price"])
  expect(visibility.at(-1)).toEqual({ quantity: false })

  await quantity.click()
  await expect.element(quantity).toBeChecked()
  expect(headerNames()).toEqual(["Product", "Quantity", "Price"])
})

test("the columns panel follows columns hidden elsewhere and can't hide locked columns", async () => {
  const screen = await renderOrders({
    columns: [
      { ...columns[0]!, enableHiding: false },
      columns[1]!,
      columns[2]!,
    ],
    initialState: { columnVisibility: { price: false } },
  })
  const panel = await openColumnsPanel()
  await expect
    .element(panel.getByRole("checkbox", { name: "Price" }))
    .not.toBeChecked()
  await expect
    .element(panel.getByRole("checkbox", { name: "Product" }))
    .toBeDisabled()

  await screen
    .getByRole("columnheader", { name: "Quantity" })
    .getByRole("button", { name: "Column menu" })
    .click()
  await page.getByRole("menuitem", { name: "Hide column" }).click()
  await expect
    .element(panel.getByRole("checkbox", { name: "Quantity" }))
    .not.toBeChecked()
})

test("searching the columns panel narrows the list, and the all-columns box acts on the matches", async () => {
  await renderOrders({
    columns: [...columns, { accessorKey: "id", header: "Order price id" }],
  })
  const panel = await openColumnsPanel()
  await panel.getByRole("searchbox", { name: "Search columns" }).fill("PRICE")
  const list = panel.getByRole("list", { name: "Columns" })
  await expect.poll(() => list.getByRole("checkbox").elements()).toHaveLength(2)
  expect(
    Array.from(list.element().querySelectorAll("li"), (li) => li.textContent)
  ).toEqual(["Price", "Order price id"])

  await panel.getByRole("checkbox", { name: "All columns" }).click()
  expect(headerNames()).toEqual(["Product", "Quantity"])
  await expect
    .element(panel.getByRole("checkbox", { name: "All columns" }))
    .not.toBeChecked()

  await panel.getByRole("searchbox", { name: "Search columns" }).fill("zzz")
  await expect.element(panel.getByText("No matching columns")).toBeVisible()
})

function panelNames() {
  const list = page
    .getByRole("region", { name: "Columns" })
    .getByRole("list", { name: "Columns" })
    .element()
  return Array.from(list.querySelectorAll("li"), (li) => li.textContent)
}

test("a column can be moved in the columns panel from the keyboard, and the grid and consumer follow", async () => {
  const orders_: string[][] = []
  function Orders() {
    const [order, setOrder] = useState<string[]>([])
    return (
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300 }}
        sidePanel={{ defaultOpenPanel: "columns" }}
        state={{ columnOrder: order }}
        onColumnOrderChange={(updater) => {
          const next = functionalUpdate(updater, order)
          orders_.push(next)
          setOrder(next)
        }}
      />
    )
  }
  await render(<Orders />)
  const handle = page.getByRole("button", { name: "Move Price", exact: true })
  handle.element().focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")

  await expect.poll(headerNames).toEqual(["Product", "Price", "Quantity"])
  expect(panelNames()).toEqual(["Product", "Price", "Quantity"])
  expect(orders_.at(-1)).toEqual(["product", "price", "quantity"])
  await expect
    .element(page.getByRole("region", { name: "Columns" }))
    .toBeVisible()
})

test("Escape during a columns panel drag cancels the move and keeps the panel open", async () => {
  await renderOrders({ sidePanel: { defaultOpenPanel: "columns" } })
  page
    .getByRole("button", { name: "Move Price", exact: true })
    .element()
    .focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{Escape}")

  await expect
    .element(page.getByRole("region", { name: "Columns" }))
    .toBeVisible()
  expect(headerNames()).toEqual(["Product", "Quantity", "Price"])
  await expect
    .element(page.getByRole("button", { name: "Move Price", exact: true }))
    .not.toHaveAttribute("aria-pressed", "true")
})

test("a column can be dragged with the pointer in the columns panel; pinned columns stay in their area", async () => {
  await renderOrders({
    sidePanel: { defaultOpenPanel: "columns" },
    columns: [...columns, { accessorKey: "id", header: "Order id" }],
    initialState: { columnPinning: { start: ["id"], end: [] } },
  })
  expect(panelNames()).toEqual(["Order id", "Product", "Quantity", "Price"])
  // Rows slide while dragging, so aim at where each row started, within the still panel.
  const region = page.getByRole("region", { name: "Columns" })
  const panelBox = region.element().getBoundingClientRect()
  const rows = Array.from(
    region
      .element()
      .querySelectorAll("[data-slot=data-grid-columns-panel-item]"),
    (li) => li.getBoundingClientRect()
  )
  const slot = (index: number) => ({
    target: region,
    coords: {
      x: rows[index]!.left + 12 - panelBox.left,
      y: rows[index]!.top + rows[index]!.height / 2 - panelBox.top,
    },
  })
  await userEvent.pointer([
    {
      target: page.getByRole("button", { name: "Move Price", exact: true }),
      keys: "[MouseLeft>]",
    },
  ])
  await userEvent.pointer([slot(2)])
  await userEvent.pointer([slot(1)])
  await userEvent.pointer([{ ...slot(1), keys: "[/MouseLeft]" }])

  await expect
    .poll(headerNames)
    .toEqual(["Order id", "Price", "Product", "Quantity"])
  expect(panelNames()).toEqual(["Order id", "Price", "Product", "Quantity"])

  await userEvent.pointer([
    {
      target: page.getByRole("button", { name: "Move Quantity", exact: true }),
      keys: "[MouseLeft>]",
    },
  ])
  await userEvent.pointer([slot(1)])
  await userEvent.pointer([slot(0)])
  await userEvent.pointer([{ ...slot(0), keys: "[/MouseLeft]" }])
  expect(headerNames()).toEqual(["Order id", "Price", "Product", "Quantity"])
})

async function openFiltersPanel() {
  await page.getByRole("button", { name: "Filters" }).click()
  const panel = page.getByRole("region", { name: "Filters" })
  await expect.element(panel).toBeVisible()
  return panel
}

function products() {
  const grid = page.getByRole("grid", { name: "Orders" }).element()
  return Array.from(
    grid.querySelectorAll('[role="row"] [aria-colindex="1"][role="gridcell"]'),
    (cell) => cell.textContent
  )
}

test("the filters panel lists the active filters with their filter UI and clears them", async () => {
  const received: ColumnFiltersState[] = []
  function Orders() {
    const [filters, setFilters] = useState<ColumnFiltersState>([
      {
        id: "quantity",
        value: {
          kind: "condition",
          join: "and",
          conditions: [{ condition: "greaterThan", values: [5] }],
        },
      },
    ])
    return (
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300 }}
        sidePanel
        quickSearch
        state={{ columnFilters: filters }}
        onColumnFiltersChange={(updater) => {
          const next = functionalUpdate(updater, filters)
          received.push(next)
          setFilters(next)
        }}
      />
    )
  }
  await render(<Orders />)
  const panel = await openFiltersPanel()
  const quantity = panel.getByRole("group", { name: "Quantity" })
  await expect.element(quantity).toBeVisible()
  await expect
    .element(quantity.getByRole("combobox", { name: "Condition", exact: true }))
    .toHaveValue("greaterThan")
  await expect
    .element(quantity.getByRole("spinbutton", { name: "Value", exact: true }))
    .toHaveValue(5)
  expect(panel.getByRole("group", { name: "Product" }).query()).toBeNull()

  // Filters set in the header show up here.
  await page
    .getByRole("button", { name: "Filter Product", exact: true })
    .click()
  await page
    .getByRole("dialog", { name: "Filter Product" })
    .getByRole("textbox", { name: "Value" })
    .fill("lamp")
  await userEvent.keyboard("{Escape}")
  await expect
    .element(panel.getByRole("group", { name: "Product" }))
    .toBeVisible()
  await expect.poll(products).toEqual(["Blue Lamp"])

  // Editing here filters the grid.
  await quantity
    .getByRole("spinbutton", { name: "Value", exact: true })
    .fill("1")
  await expect.poll(products).toEqual(["Red Lamp", "Blue Lamp"])
  await quantity
    .getByRole("spinbutton", { name: "Value", exact: true })
    .fill("5")
  await expect.poll(products).toEqual(["Blue Lamp"])

  await panel.getByRole("button", { name: "Clear Quantity filter" }).click()
  expect(panel.getByRole("group", { name: "Quantity" }).query()).toBeNull()
  expect(received.at(-1)?.map((filter) => filter.id)).toEqual(["product"])
  await expect.poll(products).toEqual(["Red Lamp", "Blue Lamp"])

  await page.getByRole("searchbox", { name: "Search" }).fill("blue")
  const search = panel.getByRole("group", { name: "Quick Search" })
  await expect.poll(() => search.query()?.textContent).toContain("“blue”")
  const clear = panel.getByRole("button", { name: "Clear filters" })
  await clear.hover()
  await expect
    .poll(
      () => document.querySelector("[data-slot=tooltip-content]")?.textContent
    )
    .toBe("Clear filters")
  await clear.click()
  expect(clear.query()).toBeNull()
  expect(received.at(-1)).toEqual([])
  await expect.element(panel.getByText("No active filters")).toBeVisible()
  await expect
    .element(page.getByRole("searchbox", { name: "Search" }))
    .toHaveValue("")
  await expect.poll(products).toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp"])
})

test("a filter can be added from the filters panel, and stays listed while it is edited", async () => {
  await renderOrders()
  const panel = await openFiltersPanel()
  await panel
    .getByRole("combobox", { name: "Add filter" })
    .selectOptions("Price")
  const price = panel.getByRole("group", { name: "Price" })
  await price
    .getByRole("combobox", { name: "Condition", exact: true })
    .selectOptions("Greater than")
  const value = price.getByRole("spinbutton", { name: "Value", exact: true })
  await value.fill("30")
  await expect.poll(products).toEqual(["Quiet Chair", "Blue Lamp"])
  await value.fill("")
  await expect.poll(products).toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp"])
  await expect.element(price).toBeVisible()
  await expect
    .element(page.getByRole("button", { name: "Filter Price", exact: true }))
    .toBeVisible()
})

test("the filters panel shows the filter UI a column declares", async () => {
  await renderOrders({
    columns: [
      {
        ...columns[0]!,
        filterFn: (row, id, value) => row.getValue(id) === value,
        filterUI: ({ column }) => (
          <button
            type="button"
            onClick={() => column.setFilterValue("Blue Lamp")}
          >
            Only Blue Lamp
          </button>
        ),
      },
      columns[1]!,
      columns[2]!,
    ],
  })
  // The header filter button opens the same UI.
  await page
    .getByRole("button", { name: "Filter Product", exact: true })
    .click()
  await page
    .getByRole("dialog", { name: "Filter Product" })
    .getByRole("button", { name: "Only Blue Lamp" })
    .click()
  await expect.poll(products).toEqual(["Blue Lamp"])
  await userEvent.keyboard("{Escape}")

  const panel = await openFiltersPanel()
  const product = panel.getByRole("group", { name: "Product" })
  await expect
    .element(product.getByRole("button", { name: "Only Blue Lamp" }))
    .toBeVisible()
  await product.getByRole("button", { name: "Clear Product filter" }).click()
  await expect.poll(products).toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp"])
})

test("a Set Filter column shows its Set Filter in the header popup and the filters panel", async () => {
  await renderOrders({
    columns: [{ ...columns[0]!, filter: "set" }, columns[1]!, columns[2]!],
  })
  await page
    .getByRole("button", { name: "Filter Product", exact: true })
    .click()
  const popup = page.getByRole("dialog", { name: "Filter Product" })
  await popup.getByRole("checkbox", { name: "Quiet Chair" }).click()
  await expect.poll(products).toEqual(["Red Lamp", "Blue Lamp"])
  await userEvent.keyboard("{Escape}")

  const panel = await openFiltersPanel()
  const product = panel.getByRole("group", { name: "Product" })
  await expect
    .element(product.getByRole("checkbox", { name: "Quiet Chair" }))
    .not.toBeChecked()
  await product.getByRole("checkbox", { name: "Red Lamp" }).click()
  await expect.poll(products).toEqual(["Blue Lamp"])
})

test("the Filter Row and the filters panel stay in sync", async () => {
  await renderOrders({ enableFilterRow: true })
  const grid = page.getByRole("grid", { name: "Orders" })
  const panel = await openFiltersPanel()

  await grid.getByRole("textbox", { name: "Product filter" }).fill("lamp")
  const product = panel.getByRole("group", { name: "Product" })
  await expect
    .element(product.getByRole("textbox", { name: "Value", exact: true }))
    .toHaveValue("lamp")
  await expect.poll(products).toEqual(["Red Lamp", "Blue Lamp"])

  await product
    .getByRole("textbox", { name: "Value", exact: true })
    .fill("blue")
  await expect
    .element(grid.getByRole("textbox", { name: "Product filter" }))
    .toHaveValue("blue")
  await expect.poll(products).toEqual(["Blue Lamp"])

  await product.getByRole("button", { name: "Clear Product filter" }).click()
  await expect
    .element(grid.getByRole("textbox", { name: "Product filter" }))
    .toHaveValue("")
  await expect.poll(products).toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp"])
})

test("the filters panel lists the Advanced Filter with its builder and clears it", async () => {
  await renderOrders({
    advancedFilter: true,
    initialState: {
      advancedFilter: {
        kind: "group",
        join: "and",
        children: [
          {
            kind: "condition",
            columnId: "quantity",
            condition: "greaterThan",
            values: [5],
          },
        ],
      },
    },
  })
  await expect.poll(products).toEqual(["Quiet Chair", "Blue Lamp"])
  const panel = await openFiltersPanel()
  const advanced = panel.getByRole("group", { name: "Advanced filter" }).first()
  await expect.element(advanced).toBeVisible()
  await advanced
    .getByRole("spinbutton", { name: "Value", exact: true })
    .fill("10")
  await expect.poll(products).toEqual(["Quiet Chair"])

  await advanced.getByRole("button", { name: "Clear advanced filter" }).click()
  expect(
    panel.getByRole("group", { name: "Advanced filter" }).elements()
  ).toHaveLength(0)
  await expect.element(panel.getByText("No active filters")).toBeVisible()
  await expect.poll(products).toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp"])
})

test("the side panel's buttons are one tab stop, and the arrow keys move between them", async () => {
  await renderOrders()
  const button = (name: string) =>
    page.getByRole("toolbar").getByRole("button", { name, exact: true })
  const cell = page.getByRole("gridcell", { name: "Red Lamp" })
  await cell.click()
  await userEvent.tab()
  await expect.element(button("Columns")).toHaveFocus()

  await userEvent.keyboard("{ArrowDown}")
  await expect.element(button("Filters")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(button("Help")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(button("Columns")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}{ArrowLeft}")
  await expect.element(button("Filters")).toHaveFocus()

  // back to the grid in one step, and to the same button again
  await userEvent.tab({ shift: true })
  await expect.element(cell).toHaveFocus()
  await userEvent.tab()
  await expect.element(button("Filters")).toHaveFocus()
  expect(
    page
      .getByRole("toolbar")
      .getByRole("button")
      .elements()
      .filter((element) => (element as HTMLElement).tabIndex === 0)
  ).toEqual([button("Filters").element()])
})

test("opening a panel from the keyboard goes into it, and Tab stays there until Escape", async () => {
  await renderOrders()
  const strip = page.getByRole("toolbar")
  for (const name of ["Columns", "Filters"]) {
    const button = strip.getByRole("button", { name, exact: true })
    ;(button.element() as HTMLElement).focus()
    await userEvent.keyboard("{Enter}")
    const panel = page.getByRole("region", { name })
    await expect
      .poll(() => panel.element().contains(document.activeElement))
      .toBe(true)
    const first = getTabbables(panel.element())[0]
    expect(document.activeElement).toBe(first)

    // back from the first control is the last one, and on from there the first
    await userEvent.tab({ shift: true })
    expect(panel.element().contains(document.activeElement)).toBe(true)
    await userEvent.tab()
    expect(document.activeElement).toBe(first)
    for (let i = 0; i < 12; i++) {
      await userEvent.tab()
      expect(panel.element().contains(document.activeElement)).toBe(true)
    }

    await userEvent.keyboard("{Escape}")
    await expect.element(panel).not.toBeInTheDocument()
    await expect.element(button).toHaveFocus()
  }
})

test("a panel opened with the mouse leaves Tab free to pass through", async () => {
  await renderOrders()
  const button = page
    .getByRole("toolbar")
    .getByRole("button", { name: "Columns", exact: true })
  await button.click()
  const panel = page.getByRole("region", { name: "Columns" })
  await expect.element(panel).toBeVisible()
  await expect.element(button).toHaveFocus()
  await userEvent.tab({ shift: true })
  expect(panel.element().contains(document.activeElement)).toBe(true)
  await userEvent.tab()
  await expect.element(button).toHaveFocus()
})

const customPanel = (content: React.ReactNode) => ({
  sidePanel: { panels: [{ id: "notes", label: "Notes", content }] },
})

test("a mouse opening after a keyboard one doesn't keep Tab in the panel", async () => {
  await render(<button>Outside</button>)
  await renderOrders(customPanel(<button>Only</button>))
  const button = page.getByRole("button", { name: "Notes", exact: true })
  const only = page.getByRole("button", { name: "Only" })
  ;(button.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  await expect.element(only).toHaveFocus()
  await userEvent.keyboard("{Escape}")
  await button.click()
  await page.getByRole("button", { name: "Outside" }).click()
  await only.click()
  await userEvent.tab()
  await expect.element(only).not.toHaveFocus()
})

test("a panel whose controls load later takes focus then, unless the user went elsewhere", async () => {
  function Late() {
    const [loaded, setLoaded] = useState(false)
    useEffect(() => {
      const timer = setTimeout(() => setLoaded(true), 300)
      return () => clearTimeout(timer)
    }, [])
    return loaded ? <button>Loaded</button> : <p>Loading</p>
  }
  await renderOrders(customPanel(<Late />))
  const button = page.getByRole("button", { name: "Notes", exact: true })
  const loaded = page.getByRole("button", { name: "Loaded" })
  ;(button.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  await expect.element(loaded).toHaveFocus()
  await userEvent.keyboard("{Escape}")
  await expect.element(button).toHaveFocus()

  await userEvent.keyboard("{Enter}{ArrowDown}")
  const help = page.getByRole("toolbar").getByRole("button", { name: "Help" })
  await expect.element(loaded).toBeVisible()
  await expect.element(help).toHaveFocus()
})

test("Tab stays in a panel that ends with radio buttons", async () => {
  await renderOrders(
    customPanel(
      <>
        <button>First</button>
        <input type="radio" name="size" aria-label="Small" defaultChecked />
        <input type="radio" name="size" aria-label="Large" />
      </>
    )
  )
  const button = page.getByRole("button", { name: "Notes", exact: true })
  ;(button.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  const first = page.getByRole("button", { name: "First" })
  await expect.element(first).toHaveFocus()
  await userEvent.tab()
  await expect.element(page.getByRole("radio", { name: "Small" })).toHaveFocus()
  await userEvent.tab()
  await expect.element(first).toHaveFocus()
})

test("an opening the host refused doesn't take focus when the host opens the panel later", async () => {
  const props = {
    "aria-label": "Orders",
    data: orders,
    columns,
    style: { height: 300 },
  }
  const panel = (openPanel: string | null) => (
    <>
      <button>Outside</button>
      <DataGrid
        {...props}
        sidePanel={{
          ...customPanel(<button>Only</button>).sidePanel,
          openPanel,
        }}
      />
    </>
  )
  const screen = await render(panel(null))
  const button = page.getByRole("button", { name: "Notes", exact: true })
  ;(button.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  const outside = page.getByRole("button", { name: "Outside" })
  await outside.click()
  await screen.rerender(panel("notes"))
  await expect.element(page.getByRole("button", { name: "Only" })).toBeVisible()
  await expect.element(outside).toHaveFocus()
})
