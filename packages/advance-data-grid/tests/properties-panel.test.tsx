import "./host-theme.css"

import {
  createInMemoryDataSource,
  DataGrid,
  type DataGridColumnDef,
  type DataGridLayout,
  type DataGridViews,
} from "@prt-ts/advance-data-grid"
import { useState, type ComponentProps } from "react"
import { beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  region: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", region: "North", product: "Lamp", quantity: 3 },
  { id: "b", region: "South", product: "Chair", quantity: 12 },
  { id: "c", region: "North", product: "Desk", quantity: 7 },
]
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product", editable: true },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    aggregationFn: "sum",
  },
]

type Props = Partial<ComponentProps<typeof DataGrid<Order>>>

const ordersGrid = (props: Props = {}) => (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    getRowId={(order) => order.id}
    style={{ height: 500 }}
    animate={false}
    sidePanel={{
      panels: ["views", "properties"],
      defaultOpenPanel: "properties",
    }}
    {...props}
  />
)

const grid = () => page.getByRole("grid", { name: "Orders" })
const panel = () => page.getByRole("region", { name: "Properties" })
const toggle = (name: string) =>
  panel().getByRole("switch", { name, exact: true })
const choice = (name: string) =>
  panel().getByRole("combobox", { name, exact: true })
const action = (name: string) =>
  panel().getByRole("button", { name, exact: true })
const texts = (columnId: string) =>
  [
    ...document.querySelectorAll(
      `[data-slot="data-grid-cell"][data-column-id="${columnId}"]`
    ),
  ].map((cell) => cell.textContent)
const rowHeight = () =>
  document.querySelector('[data-slot="data-grid-row"]')!.getBoundingClientRect()
    .height
const optionsOf = (name: string) =>
  [...(choice(name).element() as HTMLSelectElement).options].map(
    ({ text }) => text
  )

beforeEach(async () => {
  await page.viewport(1200, 900)
})

test("the panel starts from the props and changes the look", async () => {
  await render(ordersGrid({ density: "compact", bordered: true }))
  await expect.element(choice("Density")).toHaveValue("compact")
  await expect.element(toggle("Cell borders")).toBeChecked()
  await expect.element(action("Reset properties")).toBeDisabled()

  await choice("Density").selectOptions("comfortable")
  await expect.poll(rowHeight).toBe(48)
  await toggle("Cell borders").click()
  await expect
    .poll(() => document.querySelectorAll("[data-bordered]").length)
    .toBe(0)
  await choice("Stripes").selectOptions("rows")
  await expect
    .poll(
      () =>
        document.querySelectorAll('[data-slot="data-grid-row"][data-striped]')
          .length
    )
    .toBe(1)
  await choice("Text size").selectOptions("large")
  await expect.element(grid()).toHaveStyle({ fontSize: "16px" })

  await action("Reset properties").click()
  await expect.poll(rowHeight).toBe(28)
  await expect.element(toggle("Cell borders")).toBeChecked()
  await expect.element(choice("Stripes")).toHaveValue("none")
})

test("parts of the Grid can be shown and hidden", async () => {
  await render(ordersGrid({ statusBar: true }))
  const statusBar = () =>
    document.querySelector('[data-slot="data-grid-status-bar"]')
  await expect.poll(statusBar).not.toBeNull()
  await toggle("Status bar").click()
  await expect.poll(statusBar).toBeNull()

  await toggle("Group panel").click()
  await expect
    .element(page.getByRole("group", { name: "Row grouping" }))
    .toBeVisible()
  await toggle("Filter row").click()
  await expect
    .poll(() => document.querySelector('[data-slot="data-grid-filter-row"]'))
    .not.toBeNull()
  await choice("Grand total").selectOptions("bottom")
  await expect
    .poll(
      () =>
        document.querySelector('[data-slot="data-grid-grand-total-row"]')
          ?.textContent
    )
    .toContain("22")
})

test("row numbers follow the order shown and skip Group Rows", async () => {
  await render(ordersGrid({ enableRowSelection: true }))
  await toggle("Row numbers").click()
  await expect.poll(() => texts("row-number")).toEqual(["1", "2", "3"])
  const order = [...document.querySelectorAll('[role="columnheader"]')].map(
    (header) => (header as HTMLElement).dataset.columnId
  )
  expect(order.slice(0, 2)).toEqual(["select", "row-number"])

  await page.getByRole("columnheader", { name: "Product" }).click()
  await expect.poll(() => texts("product")).toEqual(["Chair", "Desk", "Lamp"])
  expect(texts("row-number")).toEqual(["1", "2", "3"])
})

test("row numbers go on over pages and leave Group Rows out", async () => {
  const { rerender } = await render(
    ordersGrid({
      rowNumbers: true,
      enablePagination: true,
      initialState: { pagination: { pageIndex: 1, pageSize: 2 } },
    })
  )
  await expect.poll(() => texts("row-number")).toEqual(["3"])
  await rerender(
    <div key="grouped">
      {ordersGrid({
        rowNumbers: true,
        initialState: { grouping: ["region"], expanded: true },
      })}
    </div>
  )
  await expect.poll(() => texts("row-number")).toEqual(["", "1", "2", "", "3"])
})

test("groups open and close together, or to a level", async () => {
  await render(
    ordersGrid({ initialState: { grouping: ["region", "product"] } })
  )
  const rows = () =>
    document.querySelectorAll('[data-slot="data-grid-row"]').length
  await expect.poll(rows).toBe(2)
  await expect.element(choice("Expand to")).toHaveValue("1")
  expect(optionsOf("Expand to")).toEqual(["Level 1", "Level 2", "Level 3"])
  await choice("Expand to").selectOptions("2")
  await expect.poll(rows).toBe(5)
  await expect.element(choice("Expand to")).toHaveValue("2")
  await action("Expand all").click()
  await expect.poll(rows).toBe(8)
  await expect.element(choice("Expand to")).toHaveValue("3")
  await action("Collapse all").click()
  await expect.poll(rows).toBe(2)
  await action("Clear grouping").click()
  await expect.poll(rows).toBe(3)
  await expect.element(action("Expand all")).not.toBeInTheDocument()
})

test("the first columns can be frozen", async () => {
  await render(ordersGrid({ enableRowSelection: true }))
  const pinned = () =>
    [
      ...document.querySelectorAll(
        '[role="columnheader"][data-pinned="start"]'
      ),
    ].map((header) => (header as HTMLElement).dataset.columnId)
  await expect.element(choice("Frozen columns")).toHaveValue("0")
  await choice("Frozen columns").selectOptions("2")
  await expect.element(choice("Frozen columns")).toHaveValue("2")
  await expect.poll(pinned).toEqual(["select", "region", "product"])
  await choice("Frozen columns").selectOptions("0")
  await expect.poll(pinned).toEqual([])
})

test("wrapping text lets rows grow", async () => {
  const long = "A long description of an order that needs several lines"
  await render(
    ordersGrid({
      data: [{ ...orders[0]!, product: long }],
      columns: columns.map((column) => ({ ...column, size: 120 })),
      fillWidth: false,
      rowHeight: 36,
    })
  )
  await expect.poll(rowHeight).toBe(36)
  await toggle("Wrap text").click()
  await expect.poll(rowHeight).toBeGreaterThan(60)
  await toggle("Wrap text").click()
  await expect.poll(rowHeight).toBe(36)
})

test("pages can be turned on", async () => {
  await render(ordersGrid({ pageSizeOptions: [2, 50] }))
  await toggle("Pages").click()
  await expect.element(choice("Rows per page")).toHaveValue("100")
  await choice("Rows per page").selectOptions("2")
  await expect.poll(() => texts("product")).toEqual(["Lamp", "Chair"])
})

test("the edit mode changes, but not while a cell is edited", async () => {
  await render(ordersGrid())
  await choice("Edit by").selectOptions("row")
  await page.getByRole("gridcell", { name: "Lamp" }).dblClick()
  await expect.element(choice("Edit by")).toBeDisabled()
  await expect
    .poll(() =>
      document.querySelector('[data-slot="data-grid-row-edit-actions"]')
    )
    .not.toBeNull()
})

test("the row with the focus is highlighted", async () => {
  await render(ordersGrid())
  await toggle("Highlight current row").click()
  const highlighted = () =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '[data-slot="data-grid-row-highlight"]'
      ),
    ].map((node) => getComputedStyle(node).display)
  await expect.poll(highlighted).toEqual(["none", "none", "none"])
  await page.getByRole("gridcell", { name: "Chair" }).click()
  await expect.poll(highlighted).toEqual(["none", "block", "none"])
})

test("views save the properties and Reset everything drops them", async () => {
  const setViews = vi.fn<(views: DataGridViews) => void>()
  await render(ordersGrid({ setViews }))
  await choice("Density").selectOptions("compact")
  await expect.poll(rowHeight).toBe(28)
  await page.getByRole("button", { name: "Views" }).click()
  await page.getByRole("textbox", { name: "View name" }).fill("Tight")
  await page.getByRole("button", { name: "Save view" }).click()
  await expect.poll(() => setViews.mock.calls.length).toBe(1)
  expect(setViews.mock.calls[0]![0].views[0]!.layout.properties).toEqual({
    density: "compact",
  })
  await page.getByRole("button", { name: "Properties", exact: true }).click()
  await action("Reset everything").click()
  await expect.poll(rowHeight).toBe(36)
  await page.getByRole("button", { name: "Views" }).click()
  await page.getByRole("button", { name: "Tight", exact: true }).click()
  await expect.poll(rowHeight).toBe(28)
})

test("a saved layout brings the properties back, without unknown values", async () => {
  const onLayoutChange = vi.fn<(layout: DataGridLayout) => void>()
  await render(
    ordersGrid({
      onLayoutChange,
      initialLayout: {
        properties: { density: "compact", striped: "zigzag", other: 1 },
      },
    })
  )
  await expect.poll(rowHeight).toBe(28)
  await expect.element(choice("Stripes")).toHaveValue("none")
  await toggle("Copy with headers").click()
  await expect
    .poll(() => onLayoutChange.mock.lastCall?.[0].properties)
    .toEqual({ density: "compact", copyHeaders: true })
})

test("the app can control the properties", async () => {
  const changes = vi.fn()
  function Controlled() {
    const [properties, setProperties] = useState({})
    return ordersGrid({
      state: { properties },
      onPropertiesChange: (updater) =>
        setProperties((old) => {
          const next = typeof updater === "function" ? updater(old) : updater
          changes(next)
          return next
        }),
    })
  }
  await render(<Controlled />)
  await choice("Density").selectOptions("compact")
  await expect.poll(rowHeight).toBe(28)
  expect(changes).toHaveBeenLastCalledWith({ density: "compact" })
})

test("the app chooses the items and adds its own", async () => {
  const onSelect = vi.fn()
  await render(
    ordersGrid({
      density: "compact",
      propertyItems: (items, { properties }) => [
        ...items.filter(({ id }) => id === "density"),
        {
          kind: "action",
          id: "refresh",
          section: "Order actions",
          label: `Refresh ${properties.density}`,
          icon: <svg data-testid="refresh-icon" />,
          onSelect,
        },
      ],
    })
  )
  await expect
    .element(panel().getByRole("group", { name: "Order actions" }))
    .toBeVisible()
  expect(panel().getByRole("switch").elements()).toHaveLength(0)
  expect(panel().getByRole("combobox").elements()).toHaveLength(1)
  expect(
    action("Refresh compact").getByTestId("refresh-icon").elements()
  ).toHaveLength(1)
  await action("Refresh compact").click()
  expect(onSelect).toHaveBeenCalledOnce()
})

test("every built-in action has an icon", async () => {
  await render(ordersGrid({ initialState: { grouping: ["region"] } }))
  await expect.element(action("Expand all")).toBeVisible()
  const actions = panel().getByRole("group", { name: "Actions" })
  for (const button of actions.getByRole("button").elements()) {
    expect(button.querySelector("svg"), button.textContent).not.toBeNull()
  }
})

test("items that don't apply are left out", async () => {
  const dataSource = createInMemoryDataSource(orders)
  await render(
    ordersGrid({
      data: undefined,
      dataSource,
      columns: columns.map((column) => ({ ...column, editable: false })),
    })
  )
  await expect.element(choice("Density")).toBeVisible()
  await expect.element(toggle("Pages")).not.toBeInTheDocument()
  await expect.element(choice("Edit by")).not.toBeInTheDocument()
  await expect.element(action("Expand all")).not.toBeInTheDocument()
  await toggle("Row numbers").click()
  await expect.poll(() => texts("row-number")).toEqual(["1", "2", "3"])
})

test("editor icons and the prop of a dropped choice show at once", async () => {
  await render(
    ordersGrid({
      columns: [
        {
          accessorKey: "product",
          header: "Product",
          editable: true,
          cellEditor: "select",
          editorOptions: ["Lamp", "Chair", "Desk"],
        },
      ],
      enableFilterRow: true,
    })
  )
  const icons = () =>
    document.querySelectorAll('[data-slot="data-grid-editor-icon"]').length
  await expect.poll(icons).toBe(0)
  await toggle("Always show editor icons").click()
  await expect.poll(icons).toBe(3)
  await toggle("Filter row").click()
  await expect.element(toggle("Filter row")).not.toBeChecked()
  await action("Reset properties").click()
  await expect.poll(icons).toBe(0)
  await expect.element(toggle("Filter row")).toBeChecked()
})

test("a Grid in a Detail Row follows the look, unless it has its own", async () => {
  await render(
    ordersGrid({
      initialState: { expanded: { a: true } },
      renderDetailRow: () => (
        <DataGrid
          aria-label="Lines"
          data={orders}
          columns={columns}
          getRowId={(order) => order.id}
          striped="columns"
          sidePanel={{
            panels: ["properties"],
            defaultOpenPanel: "properties",
          }}
          style={{ height: 300 }}
        />
      ),
    })
  )
  const lines = page.getByRole("grid", { name: "Lines" })
  await expect.element(lines).toHaveAttribute("data-density", "normal")
  const outer = page.getByRole("region", { name: "Properties" }).last()
  await outer
    .getByRole("combobox", { name: "Density" })
    .selectOptions("compact")
  await outer
    .getByRole("combobox", { name: "Text size" })
    .selectOptions("small")
  await outer.getByRole("switch", { name: "Cell borders" }).click()
  await outer.getByRole("switch", { name: "Row numbers" }).click()
  await expect.element(lines).toHaveAttribute("data-density", "compact")
  await expect.element(lines).toHaveStyle({ fontSize: "12px" })
  await expect
    .poll(() => lines.element().querySelectorAll("[data-bordered]").length)
    .toBeGreaterThan(0)
  // the columns stay its own
  expect(
    lines.element().querySelectorAll('[data-column-id="row-number"]').length
  ).toBe(0)

  const inner = page.getByRole("region", { name: "Properties" }).first()
  await expect
    .element(inner.getByRole("switch", { name: "Cell borders" }))
    .toBeChecked()
  await inner
    .getByRole("combobox", { name: "Density" })
    .selectOptions("comfortable")
  await expect.element(lines).toHaveAttribute("data-density", "comfortable")
  await expect.element(grid()).toHaveAttribute("data-density", "compact")
})

test("rows and open Detail Rows are measured again after a change", async () => {
  await render(
    ordersGrid({
      data: orders.map((order) => ({
        ...order,
        product: `${order.product} with a long name that takes some lines`,
      })),
      columns: columns.map((column) => ({ ...column, size: 120 })),
      fillWidth: false,
      initialState: { expanded: { b: true } },
      renderDetailRow: () => <div style={{ height: 150 }}>Detail</div>,
    })
  )
  // each row, or row with its Detail Row, starts where the one before ends
  const gaps = () => {
    const groups = [
      ...document.querySelectorAll('[data-slot="data-grid-row-group"]'),
    ].map((group) => group.getBoundingClientRect())
    return groups.slice(1).map((group, i) => {
      return Math.round(group.top - groups[i]!.bottom)
    })
  }
  const firstHeight = () =>
    document
      .querySelector('[data-slot="data-grid-row-group"]')!
      .getBoundingClientRect().height
  const settled = async () => {
    // past the resize observers, so a wrong end state can't slip through
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(gaps()).toEqual([0, 0])
  }
  await settled()
  await toggle("Wrap text").click()
  await settled()
  const wrapped = firstHeight()
  expect(wrapped).toBeGreaterThan(60)
  await toggle("Group panel").click()
  await settled()
  await choice("Grand total").selectOptions("top")
  await settled()
  await choice("Density").selectOptions("compact")
  await settled()
  expect(firstHeight()).toBeGreaterThan(50)
  await toggle("Wrap text").click()
  await settled()
  expect(firstHeight()).toBe(28)
  await choice("Density").selectOptions("comfortable")
  await settled()
  expect(firstHeight()).toBe(48)
})

test("row numbers count the rows in open groups on every page", async () => {
  await render(
    ordersGrid({
      rowNumbers: true,
      enablePagination: true,
      initialState: {
        grouping: ["region"],
        expanded: true,
        pagination: { pageIndex: 0, pageSize: 1 },
      },
    })
  )
  await expect.poll(() => texts("row-number")).toEqual(["", "1", "2"])
  await page.getByRole("button", { name: "Next page" }).click()
  await expect.poll(() => texts("row-number")).toEqual(["", "3"])
  await action("Collapse all").click()
  await expect.poll(() => texts("row-number")).toEqual([""])
})

test("an app that only listens for changes doesn't stop them", async () => {
  const onPropertiesChange = vi.fn()
  await render(ordersGrid({ onPropertiesChange }))
  await choice("Density").selectOptions("compact")
  await expect.poll(rowHeight).toBe(28)
  expect(onPropertiesChange).toHaveBeenCalledOnce()
})

test("a reset drops what a saved layout brought, not the app's start", async () => {
  await render(
    ordersGrid({
      initialState: { properties: { striped: "rows" } },
      initialLayout: { properties: { density: "compact" } },
    })
  )
  await expect.element(choice("Density")).toHaveValue("compact")
  await action("Reset properties").click()
  await expect.element(choice("Density")).toHaveValue("normal")
  await expect.element(choice("Stripes")).toHaveValue("rows")
})
