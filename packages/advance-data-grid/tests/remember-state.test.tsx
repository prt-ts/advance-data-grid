import "./host-theme.css"

import {
  clearRememberedState,
  createInMemoryDataSource,
  DataGrid,
  type DataGridColumnDef,
  type DataGridViews,
} from "@prt-ts/advance-data-grid"
import { StrictMode, type ComponentProps } from "react"
import { afterEach, beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  status: string
  quantity: number
}

const orders: Order[] = Array.from({ length: 1_000 }, (_, index) => ({
  id: `o${index}`,
  product: `Product ${index}`,
  status: index % 2 ? "Open" : "Done",
  quantity: index,
}))
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", size: 300 },
  { accessorKey: "status", header: "Status", filter: "set", size: 300 },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    size: 300,
  },
]

type Props = Partial<ComponentProps<typeof DataGrid<Order>>>

const ordersGrid = (props: Props = {}) => (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    getRowId={(order) => order.id}
    style={{ height: 400, width: 700 }}
    rememberState="orders"
    // these tests measure where rows rest
    animate={false}
    {...props}
  />
)

const scroller = () =>
  [...document.querySelectorAll<HTMLElement>("*")].find(
    (element) =>
      element.scrollWidth > element.clientWidth + 50 &&
      /auto|scroll/.test(getComputedStyle(element).overflowX)
  )!
const frames = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  )
const skeletons = () =>
  document.querySelectorAll('[data-slot="data-grid-skeleton-row"]').length

/** The first row in view and how many pixels of it are scrolled off. */
function firstRow() {
  const header = Math.max(
    ...[...document.querySelectorAll('[role="columnheader"]')].map(
      (cell) => cell.getBoundingClientRect().bottom
    )
  )
  const row = [...document.querySelectorAll('[data-slot="data-grid-row"]')]
    .map((item) => ({ item, box: item.getBoundingClientRect() }))
    .sort((a, b) => a.box.top - b.box.top)
    .find(({ box }) => box.bottom > header + 1)
  return row
    ? {
        name: row.item.querySelector("[data-column-id=product]")?.textContent,
        off: Math.round(header - row.box.top),
      }
    : undefined
}

const scrollTo = async (top: number, left = 0) => {
  scroller().scrollTo(left, top)
  await frames()
}

/** What leaving for another page and loading this one again does. */
async function reload(props?: Props) {
  window.dispatchEvent(new Event("pagehide"))
  await new Promise((resolve) => setTimeout(resolve, 100))
  // the screen goes without the Grid saying goodbye to memory
  return render(<div>{ordersGrid(props)}</div>)
}

beforeEach(() => page.viewport(1000, 700))
afterEach(() => clearRememberedState())

test("coming back shows the filter, sort, search, scroll position and focused cell again", async () => {
  const layout = {
    sorting: [{ id: "quantity", desc: true }],
    columnFilters: [
      { id: "status", value: { kind: "set" as const, values: ["Open"] } },
    ],
  }
  const first = await render(
    ordersGrid({ quickSearch: true, initialLayout: layout })
  )
  await page.getByRole("searchbox").fill("Product 7")
  await expect.poll(() => firstRow()?.name).toBe("Product 799")
  await scrollTo(370, 120)
  await expect.poll(() => firstRow()?.name).toBe("Product 779")
  const before = firstRow()
  await page
    .getByRole("gridcell", { name: "Product 775", exact: true })
    .click({ position: { x: 150, y: 10 } })
  const { scrollTop, scrollLeft } = scroller()
  await first.unmount()

  // the page's own defaults are back; the user's state wins
  await render(ordersGrid({ quickSearch: true }))
  // at once: no skeleton, no other rows first
  expect(skeletons()).toBe(0)
  await expect.poll(firstRow).toEqual(before)
  expect(scroller().scrollTop).toBe(scrollTop)
  expect(scroller().scrollLeft).toBe(scrollLeft)
  await expect.element(page.getByRole("searchbox")).toHaveValue("Product 7")
  await expect
    .element(page.getByRole("gridcell", { name: "Product 775", exact: true }))
    .toHaveAttribute("tabindex", "0")
  // coming back must not take the focus from the page
  expect(document.activeElement).toBe(document.body)
})

test("an edit that moved rows keeps the same row on top", async () => {
  const first = await render(ordersGrid())
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await scrollTo(100 * 36 + 5)
  await expect.poll(() => firstRow()?.name).toBe("Product 100")
  const before = firstRow()
  await first.unmount()

  const added = Array.from({ length: 7 }, (_, index) => ({
    ...orders[0]!,
    id: `new${index}`,
    product: `New ${index}`,
  }))
  const second = await render(ordersGrid({ data: [...added, ...orders] }))
  await expect.poll(firstRow).toEqual(before)
  await second.unmount()

  // the row on top is gone: the next one takes its place
  await render(
    ordersGrid({
      data: [...added, ...orders].filter(({ id }) => id !== "o100"),
    })
  )
  await expect.poll(firstRow).toEqual({ ...before, name: "Product 101" })
})

test("a page load restores the state once, from IndexedDB", async () => {
  await render(ordersGrid())
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await scrollTo(3_600)
  await expect.poll(() => firstRow()?.name).toBe("Product 100")

  const second = await reload()
  // the first Grid is still there: look at the new one
  const tops = () =>
    [...second.container.querySelectorAll<HTMLElement>("*")].map(
      (element) => element.scrollTop
    )
  await expect.poll(() => Math.max(...tops())).toBe(3_600)

  // used up: the next Grid opens as usual
  const third = await render(<section>{ordersGrid()}</section>)
  await expect
    .poll(() => third.container.querySelectorAll("[data-row-id=o0]").length)
    .toBeGreaterThan(0)
  await frames()
  expect(
    Math.max(
      ...[...third.container.querySelectorAll("*")].map((el) => el.scrollTop)
    )
  ).toBe(0)
})

test("the page and scroll position wait for rows that arrive later", async () => {
  const paged: Props = {
    enablePagination: true,
    initialState: { pagination: { pageIndex: 0, pageSize: 100 } },
  }
  const first = await render(ordersGrid(paged))
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  const next = page.getByRole("button", { name: "Next page", exact: true })
  await next.click()
  await next.click()
  await expect.poll(() => firstRow()?.name).toBe("Product 200")
  await scrollTo(20 * 36)
  await expect.poll(() => firstRow()?.name).toBe("Product 220")
  await first.unmount()

  const second = await render(ordersGrid({ ...paged, data: [] }))
  await frames()
  await second.rerender(ordersGrid(paged))
  await expect.poll(() => firstRow()?.name).toBe("Product 220")
  // and stays there
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(firstRow()?.name).toBe("Product 220")
})

test("a Data Source is asked for the restored rows", async () => {
  const dataSource = createInMemoryDataSource(orders, { delay: 20 })
  const server: Props = { data: undefined, dataSource }
  const first = await render(ordersGrid(server))
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await scrollTo(500 * 36)
  await expect.poll(() => firstRow()?.name).toBe("Product 500")
  await first.unmount()
  await render(ordersGrid(server))
  await expect.poll(() => firstRow()?.name).toBe("Product 500")
})

test("Strict Mode restores once too", async () => {
  const first = await render(<StrictMode>{ordersGrid()}</StrictMode>)
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await scrollTo(3_600)
  await first.unmount()
  await render(<StrictMode>{ordersGrid()}</StrictMode>)
  await expect.poll(() => firstRow()?.name).toBe("Product 100")
})

test("the user's state wins over the default view, and their view stays the active one", async () => {
  const stored: DataGridViews = {
    defaultViewId: "big",
    views: [
      {
        id: "big",
        name: "Biggest first",
        layout: { sorting: [{ id: "quantity", desc: true }] },
      },
      {
        id: "open",
        name: "Open orders",
        layout: {
          columnFilters: [
            { id: "status", value: { kind: "set", values: ["Open"] } },
          ],
        },
      },
    ],
  }
  const views: Props = {
    getViews: async () => stored,
    sidePanel: { defaultOpenPanel: "views" },
  }
  const view = (name: string) =>
    page
      .getByRole("listitem")
      .getByRole("button", { name: new RegExp(`^${name}`) })
  const first = await render(ordersGrid(views))
  await expect.poll(() => firstRow()?.name).toBe("Product 999")
  await view("Open orders").click()
  await expect.poll(() => firstRow()?.name).toBe("Product 1")
  await first.unmount()

  await render(ordersGrid(views))
  await expect.poll(() => firstRow()?.name).toBe("Product 1")
  await expect
    .element(view("Open orders"))
    .toHaveAttribute("aria-pressed", "true")
  expect(firstRow()?.name).toBe("Product 1")
})

test("nothing comes back when the option is off, the state is too old or it was cleared", async () => {
  const leaveScrolled = async (props?: Props) => {
    const screen = await render(ordersGrid(props))
    await expect.poll(() => firstRow()?.name).toBe("Product 0")
    await scrollTo(3_600)
    await expect.poll(() => firstRow()?.name).toBe("Product 100")
    return screen
  }
  const expectTop = async (props?: Props) => {
    const screen = await render(ordersGrid(props))
    await expect.poll(() => firstRow()?.name).toBe("Product 0")
    await frames()
    expect(scroller().scrollTop).toBe(0)
    await scrollTo(0)
    await screen.unmount()
  }
  await (await leaveScrolled({ rememberState: false })).unmount()
  await expectTop({ rememberState: false })

  await (
    await leaveScrolled({ rememberState: { key: "old", expiresAfter: 1 } })
  ).unmount()
  await new Promise((resolve) => setTimeout(resolve, 5))
  await expectTop({ rememberState: { key: "old", expiresAfter: 1 } })

  const screen = await leaveScrolled()
  await clearRememberedState("orders")
  await screen.unmount()
  await expectTop()
  await userEvent.keyboard("{Escape}")
})

test("server pages and open groups come back", async () => {
  const paged: Props = {
    data: undefined,
    dataSource: createInMemoryDataSource(orders, { delay: 20 }),
    serverPaging: true,
    initialState: { pagination: { pageIndex: 0, pageSize: 100 } },
  }
  const first = await render(ordersGrid(paged))
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await page.getByRole("button", { name: "Next page", exact: true }).click()
  await expect.poll(() => firstRow()?.name).toBe("Product 100")
  await scrollTo(20 * 36)
  await expect.poll(() => firstRow()?.name).toBe("Product 120")
  await first.unmount()
  const second = await render(ordersGrid(paged))
  await expect.poll(() => firstRow()?.name).toBe("Product 120")
  await second.unmount()
  await clearRememberedState()

  const third = await render(
    ordersGrid({ initialLayout: { grouping: ["status"] } })
  )
  const groups = () => page.getByRole("row", { expanded: true })
  await page
    .getByRole("button", { name: /expand/i })
    .first()
    .click()
  await expect.element(groups()).toBeVisible()
  await third.unmount()
  await render(ordersGrid())
  await expect.element(groups()).toBeVisible()
})

test("a search with no matches comes back, and clearing it shows the rows", async () => {
  const first = await render(ordersGrid({ quickSearch: true }))
  await page.getByRole("searchbox").fill("nothing like this")
  await expect.poll(firstRow).toBeUndefined()
  await first.unmount()
  await render(ordersGrid({ quickSearch: true }))
  await expect
    .element(page.getByRole("searchbox"))
    .toHaveValue("nothing like this")
  expect(firstRow()).toBeUndefined()
  await page.getByRole("searchbox").fill("")
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
})

test("the Grid opens as usual when IndexedDB is blocked or never answers", async () => {
  // drops the connection the Grid already has
  await new Promise((resolve) => {
    indexedDB.deleteDatabase("advance-data-grid").onsuccess = resolve
  })
  const real = Object.getOwnPropertyDescriptor(window, "indexedDB")
  const replace = (open: () => unknown) =>
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      value: { open },
    })
  const silent: { onerror?: () => void } = {}
  let opened = 0
  try {
    replace(() => {
      opened++
      throw new DOMException("Blocked", "SecurityError")
    })
    const first = await render(ordersGrid({ rememberState: "blocked" }))
    await expect.poll(() => firstRow()?.name).toBe("Product 0")
    await first.unmount()
    expect(opened).toBeGreaterThan(0)
    replace(() => silent)
    await render(ordersGrid({ rememberState: "silent" }))
    await frames()
    expect(skeletons()).toBeGreaterThan(0)
    await expect
      .poll(() => firstRow()?.name, { timeout: 3_000 })
      .toBe("Product 0")
  } finally {
    silent.onerror?.()
    if (real) Object.defineProperty(window, "indexedDB", real)
    else delete (window as { indexedDB?: unknown }).indexedDB
  }
})

test("views with an empty id or the id “original” work like any other", async () => {
  const sorted = (desc: boolean) => ({ sorting: [{ id: "quantity", desc }] })
  await render(
    ordersGrid({
      rememberState: false,
      getViews: () => ({
        defaultViewId: "",
        views: [
          { id: "", name: "Empty id", layout: sorted(true) },
          { id: "original", name: "Named original", layout: sorted(false) },
        ],
      }),
      sidePanel: { defaultOpenPanel: "views" },
    })
  )
  const pressed = () =>
    [...document.querySelectorAll('[role="listitem"] button, li button')]
      .filter((button) => button.getAttribute("aria-pressed") === "true")
      .map((button) => button.textContent)
  await expect.poll(() => firstRow()?.name).toBe("Product 999")
  await expect.poll(() => pressed().join()).toMatch(/Empty id/)
  await page.getByRole("button", { name: /^Named original/ }).click()
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await expect.poll(() => pressed().length).toBe(1)
  expect(pressed()[0]).toMatch(/Named original/)
})

test("with “marked”, only a visit marked with markReturn is restored, and once", async () => {
  const editColumn: DataGridColumnDef<Order> = {
    id: "edit",
    header: "Edit",
    size: 80,
    cell: ({ row, table }) => (
      <button onClick={() => table.markReturn()}>Edit {row.id}</button>
    ),
  }
  const marked: Props = {
    columns: [columns[0]!, editColumn, columns[1]!, columns[2]!],
    rememberState: { key: "orders", when: "marked" },
  }
  const leave = async (edit: boolean) => {
    const screen = await render(ordersGrid(marked))
    await expect.poll(() => firstRow()?.name).toBe("Product 0")
    await scrollTo(3_600)
    await expect.poll(() => firstRow()?.name).toBe("Product 100")
    if (edit) await page.getByRole("button", { name: "Edit o103" }).click()
    // longer than the wait before a change is stored
    else await new Promise((resolve) => setTimeout(resolve, 600))
    await screen.unmount()
  }
  await leave(false)
  await leave(true)
  const back = await render(ordersGrid(marked))
  await expect.poll(() => firstRow()?.name).toBe("Product 100")
  await back.unmount()
  // that visit wasn't marked
  await leave(false)
})

test.each(["client", "server"])(
  "a search on a later page comes back with its page (%s paging)",
  async (kind) => {
    const paged: Props = {
      quickSearch: true,
      initialState: { pagination: { pageIndex: 0, pageSize: 50 } },
      ...(kind === "client"
        ? { enablePagination: true }
        : {
            data: undefined,
            dataSource: createInMemoryDataSource(orders, { delay: 20 }),
            serverPaging: true,
          }),
    }
    const first = await render(ordersGrid(paged))
    await expect.poll(() => firstRow()?.name).toBe("Product 0")
    await page.getByRole("searchbox").fill("Product 7")
    await expect.poll(() => firstRow()?.name).toBe("Product 7")
    await page.getByRole("button", { name: "Next page", exact: true }).click()
    await expect.poll(() => firstRow()?.name).toBe("Product 739")
    await scrollTo(360)
    await expect.poll(() => firstRow()?.name).toBe("Product 749")
    await first.unmount()

    await render(ordersGrid(paged))
    await expect.poll(() => firstRow()?.name).toBe("Product 749")
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(firstRow()?.name).toBe("Product 749")
    // a new search still starts at the first page
    await page.getByRole("searchbox").fill("Product 8")
    await expect.poll(() => firstRow()?.name).toBe("Product 8")
  }
)

const openViews: DataGridViews = {
  defaultViewId: null,
  views: [
    {
      id: "open",
      name: "Open orders",
      layout: { sorting: [{ id: "quantity", desc: true }] },
    },
  ],
}
const openView = () =>
  page.getByRole("listitem").getByRole("button", { name: /^Open orders/ })

test("views that never load after a restore can be retried, and the active view isn't lost", async () => {
  const withViews = (getViews: Props["getViews"]): Props => ({
    getViews,
    viewsTimeout: 200,
    sidePanel: { defaultOpenPanel: "views" },
  })
  const first = await render(ordersGrid(withViews(() => openViews)))
  await openView().click()
  await expect.poll(() => firstRow()?.name).toBe("Product 999")
  await first.unmount()

  const second = await render(
    ordersGrid(withViews(() => new Promise<never>(() => {})))
  )
  await expect.poll(() => firstRow()?.name).toBe("Product 999")
  await expect
    .element(page.getByRole("button", { name: /try again|retry/i }))
    .toBeVisible()
  await second.unmount()

  await render(ordersGrid(withViews(() => openViews)))
  await expect.element(openView()).toHaveAttribute("aria-pressed", "true")
})

test("signing out in another tab forgets the state here too", async () => {
  const first = await render(ordersGrid())
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await scrollTo(3_600)
  await first.unmount()
  // what this tab gets when another one clears; the database is shared
  window.dispatchEvent(
    new StorageEvent("storage", {
      key: "advance-data-grid-clear",
      newValue: JSON.stringify({ at: 1 }),
    })
  )
  await new Promise<void>((resolve) => {
    const request = indexedDB.open("advance-data-grid")
    request.onsuccess = () => {
      const transaction = request.result.transaction(
        "remembered-state",
        "readwrite"
      )
      transaction.objectStore("remembered-state").clear()
      transaction.oncomplete = () => {
        request.result.close()
        resolve()
      }
    }
  })
  await render(ordersGrid())
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
})

test("a Data Source goes back to the same row when rows were added above it", async () => {
  const added = Array.from({ length: 7 }, (_, index) => ({
    ...orders[0]!,
    id: `new${index}`,
    product: `New ${index}`,
  }))
  for (const reportRowCount of [true, false]) {
    const server = (rows: Order[]): Props => ({
      data: undefined,
      dataSource: createInMemoryDataSource(rows, { delay: 20, reportRowCount }),
    })
    const first = await render(ordersGrid(server(orders)))
    await expect.poll(() => firstRow()?.name).toBe("Product 0")
    for (const index of [150, 250, 350, 450]) {
      await scrollTo(index * 36)
      await expect.poll(() => firstRow()?.name).toBe(`Product ${index}`)
    }
    await first.unmount()
    const second = await render(ordersGrid(server([...added, ...orders])))
    await expect.poll(() => firstRow()?.name).toBe("Product 450")
    await second.unmount()
    await clearRememberedState()
  }
})

test("the page follows the row on top, and a later first page keeps the search's page", async () => {
  const paged = (pageIndex: number): Props => ({
    initialState: { pagination: { pageIndex, pageSize: 50 } },
  })
  const client: Props = { ...paged(0), enablePagination: true }
  const first = await render(ordersGrid(client))
  await expect.poll(() => firstRow()?.name).toBe("Product 0")
  await scrollTo(38 * 36)
  await expect.poll(() => firstRow()?.name).toBe("Product 38")
  await first.unmount()
  const added = Array.from({ length: 20 }, (_, index) => ({
    ...orders[0]!,
    id: `new${index}`,
    product: `New ${index}`,
  }))
  const second = await render(
    ordersGrid({ ...client, data: [...added, ...orders] })
  )
  await expect.poll(() => firstRow()?.name).toBe("Product 38")
  await second.unmount()
  await clearRememberedState()

  const server: Props = {
    ...paged(1),
    data: undefined,
    dataSource: createInMemoryDataSource(orders, { delay: 20 }),
    serverPaging: true,
    quickSearch: true,
  }
  const third = await render(ordersGrid(server))
  await expect.poll(() => firstRow()?.name).toBe("Product 50")
  await page.getByRole("searchbox").fill("Product 7")
  await expect.poll(() => firstRow()?.name).toBe("Product 7")
  await page.getByRole("button", { name: "Next page", exact: true }).click()
  await expect.poll(() => firstRow()?.name).toBe("Product 739")
  await third.unmount()
  await render(ordersGrid(server))
  await expect.poll(() => firstRow()?.name).toBe("Product 739")
})
