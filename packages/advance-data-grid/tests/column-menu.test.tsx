import {
  DataGrid,
  DataGridBody,
  DataGridColumnMenu,
  DataGridColumnMenuItems,
  DataGridHeader,
  DataGridRoot,
  functionalUpdate,
  useDataGrid,
  type DataGridColumnDef,
  type DataGridProps,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { cdp, page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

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
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", size: 150 },
  { accessorKey: "region", header: "Region", size: 150 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

type Received = Partial<Pick<DataGridState, "sorting">>

function renderOrders(
  options: Partial<DataGridProps<Order>> = {},
  received: Received[] = []
) {
  function Orders() {
    const [sorting, setSorting] = useState<DataGridState["sorting"]>([])
    return (
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300, width: 600 }}
        {...options}
        state={{ sorting, ...options.state }}
        onSortingChange={(updater) => {
          const next = functionalUpdate(updater, sorting)
          received.push({ sorting: next })
          setSorting(next)
        }}
      />
    )
  }
  return render(<Orders />)
}

const header = (grid: Locator, name: string) =>
  grid.getByRole("columnheader", { name, exact: true })
const menuButton = (grid: Locator, name: string) =>
  header(grid, name).getByRole("button", { name: "Column menu" })
const menu = () => page.getByRole("menu")
const menuItems = () =>
  menu()
    .getByRole("menuitem")
    .elements()
    .map((item) => item.textContent)

test("the ⋮ button opens the column menu without sorting, and its items sort", async () => {
  const received: Received[] = []
  const screen = await renderOrders({}, received)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await menuButton(grid, "Region").click()
  await expect.element(menu()).toBeVisible()
  expect(received).toEqual([])
  expect(menuItems()).toEqual([
    "Sort ascending",
    "Sort descending",
    "Add to sort",
    "Clear sort",
    "Pin to start",
    "Pin to end",
    "Unpin",
    "Auto-size this column",
    "Auto-size all columns",
    "Select column",
    "Group by this column",
    "Make tree by this column",
    "Hide column",
  ])

  await menu().getByRole("menuitem", { name: "Sort descending" }).click()
  await expect.element(menu()).not.toBeInTheDocument()
  expect(received.at(-1)).toEqual({
    sorting: [{ id: "region", desc: true }],
  })
  await expect
    .element(header(grid, "Region"))
    .toHaveAttribute("aria-sort", "descending")

  await grid.getByRole("button", { name: "Product", exact: true }).click()
  expect(received.at(-1)).toEqual({
    sorting: [{ id: "product", desc: false }],
  })
})

async function choose(grid: Locator, column: string, item: string) {
  await menuButton(grid, column).click()
  await menu().getByRole("menuitem", { name: item, exact: true }).click()
  await expect.element(menu()).not.toBeInTheDocument()
}

test("add to sort and clear sort change only that column's sort", async () => {
  const received: Received[] = []
  const screen = await renderOrders({}, received)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await choose(grid, "Region", "Sort ascending")
  await choose(grid, "Quantity", "Add to sort")
  expect(received.at(-1)).toEqual({
    sorting: [
      { id: "region", desc: false },
      { id: "quantity", desc: false },
    ],
  })

  await menuButton(grid, "Quantity").click()
  await expect
    .element(menu().getByRole("menuitem", { name: "Add to sort" }))
    .toHaveAttribute("aria-disabled", "true")
  await menu().getByRole("menuitem", { name: "Clear sort" }).click()
  expect(received.at(-1)).toEqual({ sorting: [{ id: "region", desc: false }] })
})

test("pin, unpin and hide from the menu update the consumer's state", async () => {
  const pinning: DataGridState["columnPinning"][] = []
  const visibility: DataGridState["columnVisibility"][] = []
  function Orders() {
    const [columnPinning, setColumnPinning] = useState<
      DataGridState["columnPinning"]
    >({ start: [], end: [] })
    const [columnVisibility, setColumnVisibility] = useState<
      DataGridState["columnVisibility"]
    >({})
    return (
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300, width: 600 }}
        state={{ columnPinning, columnVisibility }}
        onColumnPinningChange={(updater) => {
          const next = functionalUpdate(updater, columnPinning)
          pinning.push(next)
          setColumnPinning(next)
        }}
        onColumnVisibilityChange={(updater) => {
          const next = functionalUpdate(updater, columnVisibility)
          visibility.push(next)
          setColumnVisibility(next)
        }}
      />
    )
  }
  const screen = await render(<Orders />)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await choose(grid, "Quantity", "Pin to start")
  expect(pinning.at(-1)).toEqual({ start: ["quantity"], end: [] })
  await expect
    .element(header(grid, "Quantity"))
    .toHaveAttribute("aria-colindex", "1")
  await expect
    .element(header(grid, "Quantity"))
    .toHaveAttribute("data-pinned", "start")

  await choose(grid, "Product", "Pin to end")
  expect(pinning.at(-1)).toEqual({ start: ["quantity"], end: ["product"] })

  await choose(grid, "Quantity", "Unpin")
  expect(pinning.at(-1)).toEqual({ start: [], end: ["product"] })

  await choose(grid, "Region", "Hide column")
  expect(visibility.at(-1)).toEqual({ region: false })
  await expect
    .element(grid.getByRole("columnheader", { name: "Region" }))
    .not.toBeInTheDocument()
})

test("auto-size fits one column, or every column, to its content", async () => {
  const sizing: DataGridState["columnSizing"][] = []
  const screen = await renderOrders({
    columns: [
      { accessorKey: "product", header: "Product", size: 300 },
      { accessorKey: "region", header: "Region", size: 300 },
    ],
    onColumnSizingChange: (updater) => {
      sizing.push(functionalUpdate(updater, sizing.at(-1) ?? {}))
    },
  })
  const grid = screen.getByRole("grid", { name: "Orders" })

  await choose(grid, "Product", "Auto-size this column")
  expect(Object.keys(sizing.at(-1) ?? {})).toEqual(["product"])
  expect(sizing.at(-1)?.product).toBeLessThan(200)

  await choose(grid, "Product", "Auto-size all columns")
  expect(Object.keys(sizing.at(-1) ?? {}).sort()).toEqual(["product", "region"])
  expect(sizing.at(-1)?.region).toBeLessThan(200)
})

function rightClick(target: Locator) {
  const element = target.element()
  const { left, top } = element.getBoundingClientRect()
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    button: 2,
    clientX: left + 20,
    clientY: top + 10,
  })
  element.dispatchEvent(event)
  return event
}

test("right-clicking a header opens its menu instead of the browser's, and never sorts", async () => {
  const received: Received[] = []
  const screen = await renderOrders({}, received)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await grid.getByRole("button", { name: "Region", exact: true }).click({
    button: "right",
  })
  await expect.element(menu()).toBeVisible()
  expect(menu().element().getAttribute("aria-label")).toBe("Region")
  expect(received).toEqual([])
  await userEvent.keyboard("{Escape}")
  await expect.element(menu()).not.toBeInTheDocument()

  expect(rightClick(header(grid, "Product")).defaultPrevented).toBe(true)
  await expect.element(menu()).toHaveAttribute("aria-label", "Product")
})

test("the grid and each column choose where the menu opens from", async () => {
  const screen = await renderOrders({
    columnMenuTrigger: "button",
    columns: [
      { accessorKey: "product", header: "Product" },
      {
        accessorKey: "region",
        header: "Region",
        columnMenuTrigger: "contextmenu",
      },
      {
        accessorKey: "quantity",
        header: "Quantity",
        columnMenuTrigger: "none",
      },
    ],
  })
  const grid = screen.getByRole("grid", { name: "Orders" })

  // grid setting: button only
  await expect.element(menuButton(grid, "Product")).toBeInTheDocument()
  expect(rightClick(header(grid, "Product")).defaultPrevented).toBe(false)
  await expect.element(menu()).not.toBeInTheDocument()

  // column: right-click only
  await expect.element(menuButton(grid, "Region")).not.toBeInTheDocument()
  expect(rightClick(header(grid, "Region")).defaultPrevented).toBe(true)
  await expect.element(menu()).toHaveAttribute("aria-label", "Region")
  await userEvent.keyboard("{Escape}")

  // column: no menu at all
  await expect.element(menuButton(grid, "Quantity")).not.toBeInTheDocument()
  expect(rightClick(header(grid, "Quantity")).defaultPrevented).toBe(false)
  await grid.getByRole("button", { name: "Quantity", exact: true }).click()
  await userEvent.keyboard("{Shift>}{F10}{/Shift}")
  await expect.element(menu()).not.toBeInTheDocument()
})

test.each([
  ["{Shift>}{F10}{/Shift}", true],
  ["{ContextMenu}", true],
  // Alt+ArrowDown opens the filter when there is one
  ["{Alt>}{ArrowDown}{/Alt}", false],
])(
  "%s on a focused header opens its menu, which works from the keyboard and gives focus back",
  async (keys, enableColumnFilters) => {
    const received: Received[] = []
    const screen = await renderOrders({ enableColumnFilters }, received)
    const grid = screen.getByRole("grid", { name: "Orders" })
    const regionHeader = header(grid, "Region").element() as HTMLElement
    regionHeader.focus()
    expect(document.activeElement).toBe(regionHeader)

    await userEvent.keyboard(keys)
    await expect.element(menu()).toBeVisible()
    await expect
      .element(menu().getByRole("menuitem", { name: "Sort ascending" }))
      .toHaveFocus()
    expect(received).toEqual([])

    await userEvent.keyboard("{ArrowDown}{Enter}")
    await expect.element(menu()).not.toBeInTheDocument()
    expect(received.at(-1)).toEqual({ sorting: [{ id: "region", desc: true }] })
    await expect.element(header(grid, "Region")).toHaveFocus()

    await userEvent.keyboard(keys)
    await expect.element(menu()).toBeVisible()
    await userEvent.keyboard("{Escape}")
    await expect.element(menu()).not.toBeInTheDocument()
    await expect.element(header(grid, "Region")).toHaveFocus()
  }
)

test("consumers add, remove and reorder menu items", async () => {
  const selected: string[] = []
  const screen = await renderOrders({
    columnMenuItems: (items, { column }) => [
      {
        id: "copyName",
        label: `Copy ${column.id}`,
        group: "custom",
        onSelect: () => selected.push(column.id),
      },
      {
        id: "highlight",
        label: "Highlight",
        group: "custom",
        checked: column.id === "region",
        onSelect: () => selected.push(`highlight ${column.id}`),
      },
      ...items
        .filter((item) => item.group !== "pin" && item.id !== "autoSizeAll")
        .reverse(),
    ],
  })
  const grid = screen.getByRole("grid", { name: "Orders" })

  await menuButton(grid, "Region").click()
  await expect.element(menu()).toBeVisible()
  const names = [
    ...menu()
      .element()
      .querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"]'),
  ].map((item) => item.textContent)
  expect(names).toEqual([
    "Copy region",
    "Highlight",
    "Hide column",
    "Make tree by this column",
    "Group by this column",
    "Select column",
    "Auto-size this column",
    "Clear sort",
    "Add to sort",
    "Sort descending",
    "Sort ascending",
  ])
  await expect
    .element(menu().getByRole("menuitemcheckbox", { name: "Highlight" }))
    .toHaveAttribute("aria-checked", "true")
  await menu().getByRole("menuitem", { name: "Copy region" }).click()
  expect(selected).toEqual(["region"])
})

test("the ready-made grid's columnMenu slot replaces the whole menu", async () => {
  const screen = await renderOrders({
    columnMenu: ({ column, items, close }) => (
      <>
        <p>Options for {column.id}</p>
        <DataGridColumnMenuItems
          items={items.filter((item) => item.group === "sort")}
        />
        <button type="button" onClick={close}>
          Done
        </button>
      </>
    ),
  })
  const grid = screen.getByRole("grid", { name: "Orders" })

  await menuButton(grid, "Quantity").click()
  await expect.element(menu().getByText("Options for quantity")).toBeVisible()
  expect(menuItems()).toEqual([
    "Sort ascending",
    "Sort descending",
    "Add to sort",
    "Clear sort",
  ])
  await menu().getByRole("button", { name: "Done" }).click()
  await expect.element(menu()).not.toBeInTheDocument()
})

test("built from blocks, the header takes a custom column menu or none", async () => {
  function Orders({ menu }: { menu?: "custom" | "none" }) {
    const grid = useDataGrid({
      data: orders,
      columns,
      getRowId: (order) => order.id,
    })
    return (
      <DataGridRoot grid={grid} aria-label="Orders" style={{ height: 300 }}>
        <DataGridHeader
          columnMenu={
            menu === "none" ? null : (
              <DataGridColumnMenu<Order>>
                {({ column }) => <p>Custom {column.id}</p>}
              </DataGridColumnMenu>
            )
          }
        />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  const screen = await render(<Orders menu="custom" />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  await menuButton(grid, "Region").click()
  await expect.element(page.getByText("Custom region")).toBeVisible()
  await userEvent.keyboard("{Escape}")

  await screen.rerender(<Orders menu="none" />)
  await menuButton(grid, "Region").click()
  await expect.element(page.getByText("Custom region")).not.toBeInTheDocument()
})

interface Wide {
  index: number
}
const wideColumns: DataGridColumnDef<Wide>[] = Array.from(
  { length: 12 },
  (_, column) => ({
    id: `c${column + 1}`,
    header: `Column ${column + 1}`,
    size: 150,
    accessorFn: (row: Wide) => `R${row.index + 1}C${column + 1}`,
  })
)
const wideRows: Wide[] = Array.from({ length: 50 }, (_, index) => ({ index }))

const popupEdges = () => {
  const { left, right, top } = menu().element().getBoundingClientRect()
  return {
    left: Math.round(left),
    right: Math.round(right),
    top: Math.round(top),
  }
}

test("the menu is non-modal and stays under its header as the grid scrolls, pinned or not", async () => {
  await page.viewport(1200, 800)
  const sorting: DataGridState["sorting"][] = []
  const screen = await render(
    <div style={{ height: 3000, paddingInlineStart: 300 }}>
      <DataGrid
        aria-label="Wide"
        data={wideRows}
        columns={wideColumns}
        initialState={{ columnPinning: { start: [], end: ["c12"] } }}
        onSortingChange={(updater) =>
          sorting.push(functionalUpdate(updater, sorting.at(-1) ?? []))
        }
        style={{ height: 300, width: 700 }}
      />
    </div>
  )
  const grid = screen.getByRole("grid", { name: "Wide" })
  const scroller = grid.element() as HTMLElement

  await menuButton(grid, "Column 3").click()
  await expect.element(menu()).toBeVisible()
  const headerRect = () =>
    header(grid, "Column 3").element().getBoundingClientRect()
  await expect
    .poll(() => popupEdges().right)
    .toBe(Math.round(headerRect().right))
  // Fluent's menu slides in
  await expect
    .poll(() => popupEdges().top)
    .toBeGreaterThanOrEqual(Math.round(headerRect().bottom))
  expect(getComputedStyle(document.documentElement).overflow).not.toBe("hidden")
  expect(getComputedStyle(document.body).overflow).not.toBe("hidden")

  scroller.scrollLeft = 120
  await expect
    .poll(() => popupEdges().right)
    .toBe(Math.round(headerRect().right))
  window.scrollTo(0, 40)
  await expect.poll(() => window.scrollY).toBe(40)
  await expect
    .poll(() => popupEdges().top)
    .toBeGreaterThanOrEqual(Math.round(headerRect().bottom))
  window.scrollTo(0, 0)

  // the rest of the page still takes clicks while the menu is open
  await grid.getByRole("button", { name: "Column 4", exact: true }).click()
  expect(sorting.at(-1)).toEqual([{ id: "c4", desc: false }])
  await expect.element(menu()).not.toBeInTheDocument()

  await menuButton(grid, "Column 12").click()
  const pinnedRect = () =>
    header(grid, "Column 12").element().getBoundingClientRect()
  await expect
    .poll(() => popupEdges().right)
    .toBe(Math.round(pinnedRect().right))
  scroller.scrollLeft = 400
  await expect
    .poll(() => popupEdges().right)
    .toBe(Math.round(pinnedRect().right))

  // a second press on the ⋮ button closes the menu
  await menuButton(grid, "Column 12").click()
  await expect.element(menu()).not.toBeInTheDocument()
})

test("a menu whose header scrolls out of the grid closes", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Wide"
      data={wideRows}
      columns={wideColumns}
      style={{ height: 300, width: 700 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Wide" })
  await menuButton(grid, "Column 1").click()
  await expect.element(menu()).toBeVisible()
  ;(grid.element() as HTMLElement).scrollLeft = 1200
  await expect.element(menu()).not.toBeInTheDocument()
})

test("the ⋮ button shows on hover and focus, and always on touch screens", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })
  const opacity = () =>
    getComputedStyle(menuButton(grid, "Region").element()).opacity

  await expect.element(menuButton(grid, "Region")).toBeInTheDocument()
  expect(opacity()).toBe("0")
  await header(grid, "Region").hover()
  await expect.poll(opacity).toBe("1")
  await page.getByRole("grid").getByRole("gridcell").first().hover()
  await expect.poll(opacity).toBe("0")
  ;(header(grid, "Region").element() as HTMLElement).focus()
  await expect.poll(opacity).toBe("1")
  ;(header(grid, "Region").element() as HTMLElement).blur()

  await cdp().send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 1,
  })
  try {
    expect(matchMedia("(pointer: coarse)").matches).toBe(true)
    await expect.poll(opacity).toBe("1")
  } finally {
    await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false })
  }
})

test.each(["ltr", "rtl"] as const)(
  "the ⋮ button sits at the header's end (%s)",
  async (dir) => {
    const screen = await render(
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        direction={dir}
        style={{ height: 300, width: 600 }}
      />
    )
    const grid = screen.getByRole("grid", { name: "Orders" })
    const cell = header(grid, "Region").element().getBoundingClientRect()
    const button = menuButton(grid, "Region").element().getBoundingClientRect()
    const label = grid
      .getByRole("button", { name: "Region", exact: true })
      .element()
      .getBoundingClientRect()
    if (dir === "ltr") {
      expect(button.left).toBeGreaterThanOrEqual(label.right)
      expect(cell.right - button.right).toBeLessThan(16)
    } else {
      expect(button.right).toBeLessThanOrEqual(label.left)
      expect(button.left - cell.left).toBeLessThan(16)
    }
  }
)

test("the row selection column has no column menu", async () => {
  const screen = await renderOrders({ enableRowSelection: true })
  const grid = screen.getByRole("grid", { name: "Orders" })
  const selectHeader = grid.getByRole("columnheader").first()
  await expect
    .element(selectHeader.getByRole("checkbox", { name: /select all/i }))
    .toBeInTheDocument()
  expect(
    selectHeader.getByRole("button", { name: "Column menu" }).query()
  ).toBeNull()
  expect(rightClick(selectHeader).defaultPrevented).toBe(false)
})

test("with a filter, Alt+ArrowDown opens the filter and Shift+F10 the menu, whose keys stay in it", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })
  const tabStop = () =>
    grid.element().querySelector('[role="gridcell"][data-tab-stop]')
  const firstCell = grid.getByRole("gridcell", { name: "Lamp" }).element()
  expect(tabStop()).toBe(firstCell)
  const regionHeader = header(grid, "Region").element() as HTMLElement
  regionHeader.focus()

  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
  const filter = page.getByRole("dialog", { name: "Filter Region" })
  await expect.element(filter).toBeVisible()
  await expect.element(menu()).not.toBeInTheDocument()
  await userEvent.keyboard("{Escape}")
  await expect.element(filter).not.toBeInTheDocument()
  await expect.element(header(grid, "Region")).toHaveFocus()

  await userEvent.keyboard("{Shift>}{F10}{/Shift}")
  await expect
    .element(menu().getByRole("menuitem", { name: "Sort ascending" }))
    .toHaveFocus()
  // The menu is portaled: its arrow keys must not move the grid's focus.
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}")
  await expect
    .element(menu().getByRole("menuitem", { name: "Sort descending" }))
    .toHaveFocus()
  expect(tabStop()).toBe(firstCell)
  expect(grid.element().contains(document.activeElement)).toBe(false)
  await userEvent.keyboard("{Escape}")
  await expect.element(header(grid, "Region")).toHaveFocus()

  await userEvent.keyboard("{ContextMenu}")
  await expect.element(menu()).toBeVisible()
  await userEvent.keyboard("{Escape}")
})

test("the menu's labels come from the text table", async () => {
  const screen = await renderOrders({
    text: {
      columnMenuButton: "Spaltenmenü",
      columnMenuSortAscending: "Aufsteigend sortieren",
      columnMenuSortDescending: "Absteigend sortieren",
      columnMenuHide: "Spalte ausblenden",
    },
  })
  const grid = screen.getByRole("grid", { name: "Orders" })

  await header(grid, "Region")
    .getByRole("button", { name: "Spaltenmenü" })
    .click()
  await expect.element(menu()).toBeVisible()
  expect(menuItems()).toEqual([
    "Aufsteigend sortieren",
    "Absteigend sortieren",
    "Add to sort",
    "Clear sort",
    "Pin to start",
    "Pin to end",
    "Unpin",
    "Auto-size this column",
    "Auto-size all columns",
    "Select column",
    "Group by this column",
    "Make tree by this column",
    "Spalte ausblenden",
  ])
})

test("the menu's Group by item groups rows by the column, and Ungroup removes it", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })

  await choose(grid, "Region", "Group by this column")
  const tree = screen.getByRole("treegrid", { name: "Orders" })
  await expect
    .element(tree.getByRole("row", { name: /North \(2\)/ }))
    .toBeVisible()
  await expect
    .element(tree.getByRole("row", { name: /South \(1\)/ }))
    .toBeVisible()

  await choose(tree, "Region", "Ungroup")
  await expect
    .element(screen.getByRole("grid", { name: "Orders" }))
    .toBeVisible()
  await expect
    .element(
      screen
        .getByRole("grid", { name: "Orders" })
        .getByRole("gridcell", { name: "Desk" })
    )
    .toBeVisible()
})
