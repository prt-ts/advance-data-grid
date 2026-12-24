import "./host-theme.css"

import {
  createInMemoryDataSource,
  DataGrid,
  type DataGridColumnDef,
  type DataGridRowsRequest,
  type DataGridViews,
} from "@prt-ts/advance-data-grid"
import { StrictMode, type ComponentProps } from "react"
import { beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Lamp", quantity: 3 },
  { id: "b", product: "Chair", quantity: 12 },
  { id: "c", product: "Desk", quantity: 7 },
]
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]
const stored: DataGridViews = {
  defaultViewId: "big",
  views: [
    {
      id: "big",
      name: "Biggest first",
      layout: { sorting: [{ id: "quantity", desc: true }] },
    },
    {
      id: "names",
      name: "Names only",
      layout: { columnVisibility: { quantity: false } },
    },
  ],
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

const ordersGrid = (props: Partial<ComponentProps<typeof DataGrid<Order>>>) => (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    getRowId={(order) => order.id}
    style={{ height: 400 }}
    sidePanel={{ defaultOpenPanel: "views" }}
    {...props}
  />
)

const grid = () => page.getByRole("grid", { name: "Orders" })
const panel = () => page.getByRole("region", { name: "Views" })
const view = (name: string) =>
  panel()
    .getByRole("listitem")
    .getByRole("button", { name: new RegExp(`^${name}( Changed)?$`) })
const nameBox = () => panel().getByRole("textbox", { name: "View name" })
const skeletonRows = () =>
  document.querySelectorAll('[data-slot="data-grid-skeleton-row"]')
const products = () =>
  [
    ...document.querySelectorAll(
      '[data-slot="data-grid-cell"][data-column-id=product]'
    ),
  ].map((cell) => cell.textContent)

beforeEach(async () => {
  await page.viewport(1000, 700)
})

test("the Grid waits for its views, then opens with the default one", async () => {
  const views = deferred<DataGridViews>()
  const getViews = vi.fn(() => views.promise)
  await render(ordersGrid({ getViews }))
  // the original layout as a skeleton, which can't be used yet
  await expect.poll(() => skeletonRows().length).toBeGreaterThan(3)
  await expect
    .element(page.getByText("Loading views").first())
    .toBeInTheDocument()
  const headers = [...document.querySelectorAll('[role="columnheader"]')]
  expect(headers.map((header) => header.textContent)).toEqual([
    "Product",
    "Quantity",
  ])
  expect(headers.every((header) => header.closest("[inert]"))).toBe(true)
  expect(products()).toEqual([])

  views.resolve(stored)
  await expect.poll(products).toEqual(["Chair", "Desk", "Lamp"])
  expect(getViews).toHaveBeenCalledTimes(1)
  expect(skeletonRows()).toHaveLength(0)
  expect(document.querySelector("[inert]")).toBeNull()
  await expect
    .element(view("Biggest first"))
    .toHaveAttribute("aria-pressed", "true")
  // nothing to save to
  expect(nameBox().query()).toBeNull()
  expect(
    panel()
      .getByRole("button", { name: /^Rename/ })
      .query()
  ).toBeNull()

  await view("Original").click()
  await expect.poll(products).toEqual(["Lamp", "Chair", "Desk"])
})

test("views open once under Strict Mode", async () => {
  await render(
    <StrictMode>{ordersGrid({ getViews: async () => stored })}</StrictMode>
  )
  await expect.poll(products).toEqual(["Chair", "Desk", "Lamp"])
})

test("rows are asked for while the views load, and again only when the view changes them", async () => {
  const source = createInMemoryDataSource(orders)
  const requests: DataGridRowsRequest[] = []
  const dataSource = {
    ...source,
    getRows: (request: DataGridRowsRequest) => {
      requests.push(request)
      return source.getRows(request)
    },
  }
  const views = deferred<DataGridViews>()
  const screen = await render(
    ordersGrid({ data: undefined, dataSource, getViews: () => views.promise })
  )
  await expect.poll(() => requests.length).toBe(1)
  expect(document.querySelector("[inert]")).not.toBeNull()

  views.resolve({ ...stored, defaultViewId: "names" })
  await expect.poll(products).toEqual(["Lamp", "Chair", "Desk"])
  expect(requests).toHaveLength(1)

  await view("Biggest first").click()
  await expect.poll(products).toEqual(["Chair", "Desk", "Lamp"])
  expect(requests).toHaveLength(2)
  await screen.unmount()
})

test("the Grid opens without views when they fail, and can't save over them until a retry works", async () => {
  const getViews = vi
    .fn<() => Promise<DataGridViews>>()
    .mockRejectedValueOnce(new Error("down"))
    .mockResolvedValue(stored)
  const setViews = vi.fn()
  await render(ordersGrid({ getViews, setViews }))
  await expect.poll(products).toEqual(["Lamp", "Chair", "Desk"])
  await expect
    .element(panel().getByText("Couldn't load your views"))
    .toBeVisible()
  expect(nameBox().query()).toBeNull()

  await panel().getByRole("button", { name: "Retry" }).click()
  await expect.element(view("Biggest first")).toBeVisible()
  await expect.element(nameBox()).toBeVisible()
  // the user may have started working: the layout stays
  expect(products()).toEqual(["Lamp", "Chair", "Desk"])
  expect(setViews).not.toHaveBeenCalled()
})

test("views that take too long don't hold the Grid up, and are listed when they arrive", async () => {
  const views = deferred<DataGridViews>()
  const setViews = vi.fn()
  await render(
    ordersGrid({ getViews: () => views.promise, setViews, viewsTimeout: 100 })
  )
  await expect.poll(products).toEqual(["Lamp", "Chair", "Desk"])
  await expect
    .element(panel().getByText("Couldn't load your views"))
    .toBeVisible()
  expect(nameBox().query()).toBeNull()

  views.resolve(stored)
  await expect.element(view("Biggest first")).toBeVisible()
  await expect.element(nameBox()).toBeVisible()
  expect(products()).toEqual(["Lamp", "Chair", "Desk"])
})

test("a result that isn't views counts as a failure", async () => {
  await render(
    ordersGrid({
      getViews: async () => ({ nope: true }) as unknown as DataGridViews,
    })
  )
  await expect
    .element(panel().getByText("Couldn't load your views"))
    .toBeVisible()
  await expect.element(grid()).toBeVisible()
})

test("users save the layout as a view, change it and choose the default", async () => {
  const setViews = vi.fn<(views: DataGridViews) => void>()
  await render(ordersGrid({ setViews }))
  await grid().getByRole("button", { name: "Product", exact: true }).click()
  await expect.poll(products).toEqual(["Chair", "Desk", "Lamp"])
  await expect.element(view("Original")).toHaveTextContent("Original Changed")

  await nameBox().fill("By name")
  await userEvent.keyboard("{Enter}")
  await expect.element(view("By name")).toHaveAttribute("aria-pressed", "true")
  await expect.element(nameBox()).toHaveValue("")
  const last = () => setViews.mock.lastCall![0]
  await expect.poll(() => setViews.mock.calls.length).toBe(1)
  expect(last().views).toMatchObject([
    {
      name: "By name",
      layout: { sorting: [{ id: "product", desc: false }] },
    },
  ])
  expect(JSON.parse(JSON.stringify(last()))).toEqual(last())

  // the same name again
  await nameBox().fill("by NAME")
  await expect
    .element(panel().getByText("There is already a view with this name"))
    .toBeVisible()
  await expect
    .element(panel().getByRole("button", { name: "Save view" }))
    .toBeDisabled()
  await nameBox().fill("")

  // change it, discard, change it, save
  await grid().getByRole("button", { name: "Product", exact: true }).click()
  await expect.element(view("By name")).toHaveTextContent("By name Changed")
  await panel().getByRole("button", { name: "Discard changes" }).click()
  await expect.poll(products).toEqual(["Chair", "Desk", "Lamp"])
  await grid().getByRole("button", { name: "Product", exact: true }).click()
  await panel().getByRole("button", { name: "Save changes" }).click()
  await expect.poll(() => setViews.mock.calls.length).toBe(2)
  expect(last().views[0]!.layout.sorting).toEqual([
    { id: "product", desc: true },
  ])
  await expect.element(view("By name")).toHaveTextContent("By name")

  await panel()
    .getByRole("button", { name: "Make By name the default" })
    .click()
  await expect.poll(() => last().defaultViewId).toBe(last().views[0]!.id)
  await expect
    .element(panel().getByRole("button", { name: "By name is the default" }))
    .toHaveAttribute("aria-pressed", "true")
})

test("a view can be renamed and deleted from the keyboard", async () => {
  const setViews = vi.fn<(views: DataGridViews) => void>()
  await render(ordersGrid({ getViews: async () => stored, setViews }))
  await panel().getByRole("button", { name: "Rename Names only" }).click()
  const rename = panel().getByRole("listitem").getByRole("textbox")
  await expect.element(rename).toHaveFocus()
  await userEvent.keyboard("{Escape}")
  // Escape leaves the name, not the panel
  await expect.element(view("Names only")).toHaveFocus()

  await panel().getByRole("button", { name: "Rename Names only" }).click()
  await rename.fill("Products")
  await userEvent.keyboard("{Enter}")
  await expect.element(view("Products")).toHaveFocus()

  await panel().getByRole("button", { name: "Delete Biggest first" }).click()
  await expect.element(view("Biggest first")).toBeVisible()
  await panel().getByRole("button", { name: "Delete", exact: true }).click()
  await expect.element(view("Original")).toHaveFocus()
  await expect
    .poll(() => setViews.mock.lastCall?.[0])
    .toEqual({
      defaultViewId: null,
      views: [{ ...stored.views[1], name: "Products" }],
    })
  // the layout stays as it was
  expect(products()).toEqual(["Chair", "Desk", "Lamp"])
})

test("views can be put in another order; the original layout stays first", async () => {
  const setViews = vi.fn<(views: DataGridViews) => void>()
  await render(ordersGrid({ getViews: async () => stored, setViews }))
  const names = () =>
    [...document.querySelectorAll('[data-slot="data-grid-view"]')].map((item) =>
      item.textContent.trim()
    )
  const move = (name: string) =>
    panel().getByRole("button", { name: `Move ${name}`, exact: true })
  await expect.poll(names).toEqual(["Original", "Biggest first", "Names only"])
  expect(move("Original").query()).toBeNull()

  move("Names only").element().focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{Escape}")
  // Escape cancels the move, not the panel
  await expect.element(panel()).toBeVisible()
  expect(names()).toEqual(["Original", "Biggest first", "Names only"])
  expect(setViews).not.toHaveBeenCalled()

  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")
  await expect.poll(names).toEqual(["Original", "Names only", "Biggest first"])
  await expect
    .poll(() => setViews.mock.lastCall?.[0])
    .toEqual({
      defaultViewId: "big",
      views: [stored.views[1], stored.views[0]],
    })

  // rows slide while dragging, so aim at where the last one started
  const region = panel().element().getBoundingClientRect()
  const last = move("Biggest first").element().getBoundingClientRect()
  const slot = (dy: number) => ({
    target: panel(),
    coords: {
      x: last.left + 8 - region.left,
      y: last.top + last.height / 2 + dy - region.top,
    },
  })
  await userEvent.pointer([
    { target: move("Names only"), keys: "[MouseLeft>]" },
  ])
  await userEvent.pointer([slot(-8)])
  await userEvent.pointer([slot(0)])
  await userEvent.pointer([{ ...slot(0), keys: "[/MouseLeft]" }])
  await expect.poll(names).toEqual(["Original", "Biggest first", "Names only"])
})

test("views keep their order without setViews", async () => {
  await render(ordersGrid({ getViews: async () => stored }))
  await expect.element(view("Names only")).toBeVisible()
  expect(
    panel()
      .getByRole("button", { name: /^Move / })
      .query()
  ).toBeNull()
})

test("saves run one at a time, and a failed one can be sent again", async () => {
  const first = deferred<void>()
  const setViews = vi
    .fn<(views: DataGridViews) => Promise<void>>()
    .mockReturnValueOnce(first.promise)
    .mockRejectedValueOnce(new Error("down"))
    .mockResolvedValue()
  await render(ordersGrid({ setViews }))
  for (const name of ["One", "Two", "Three"]) {
    await nameBox().fill(name)
    await userEvent.keyboard("{Enter}")
    await expect.element(view(name)).toBeVisible()
  }
  expect(setViews).toHaveBeenCalledTimes(1)

  first.resolve()
  await expect
    .element(panel().getByText("Couldn't save your views"))
    .toBeVisible()
  expect(setViews).toHaveBeenCalledTimes(2)
  await panel().getByRole("button", { name: "Retry" }).click()
  await expect.poll(() => setViews.mock.calls.length).toBe(3)
  expect(setViews.mock.lastCall![0].views.map(({ name }) => name)).toEqual([
    "One",
    "Two",
    "Three",
  ])
  await expect
    .element(panel().getByText("Couldn't save your views"))
    .not.toBeInTheDocument()
})
