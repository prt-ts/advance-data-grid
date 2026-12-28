import { parseExcel, wranglerExcel } from "@prt-ts/advance-data-grid/excel"
import {
  applyWranglerSteps,
  createWranglerTable,
  DataWrangler,
  type DataWranglerProps,
  wranglerCsv,
  wranglerJson,
  runWranglerSteps,
  wranglerPandasCode,
  type WranglerParams,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

const orders = [
  {
    id: 1,
    customer: { name: "Ana", address: { city: "Oslo" } },
    lines: [
      { item: "Desk", price: 320 },
      { item: "Lamp", price: 40 },
    ],
  },
  { id: 2, customer: { name: "Bo", address: null }, lines: [] },
  {
    id: 3,
    customer: { name: "Ana", address: { city: "Oslo" } },
    lines: ["gift", ["a", "b"]],
  },
]

const step = (operation: string, params: WranglerParams): WranglerStep => ({
  id: `${operation}-${JSON.stringify(params)}`,
  operation,
  params,
})

const apply = (operation: string, params: WranglerParams) =>
  applyWranglerSteps(orders, [step(operation, params)])

beforeEach(() => page.viewport(1200, 900))

test("objects and lists come back as objects and lists", () => {
  expect(applyWranglerSteps(orders, [])).toStrictEqual(orders)
  expect(
    applyWranglerSteps(orders, [step("dropColumns", { columns: ["id"] })])
  ).toStrictEqual(orders.map(({ customer, lines }) => ({ customer, lines })))
})

test("operations compare nested values by their content", () => {
  const ids = (rows: Record<string, unknown>[]) => rows.map((row) => row.id)
  expect(
    ids(apply("dropDuplicates", { columns: ["customer"], keep: "first" }))
  ).toEqual([1, 2])
  expect(
    apply("groupBy", { columns: ["customer"] }).map((row) => row.count)
  ).toEqual([2, 1])
  expect(
    ids(apply("sort", { column: "customer", direction: "descending" }))
  ).toEqual([2, 1, 3])
  expect(
    ids(
      apply("filter", {
        column: "customer",
        condition: "contains",
        value: "oslo",
      })
    )
  ).toEqual([1, 3])
  expect(apply("changeType", { column: "lines", type: "text" })[1]!.lines).toBe(
    "[]"
  )
  expect(
    apply("changeType", { column: "lines", type: "boolean" })[1]!.lines
  ).toBe(null)
})

test("the pandas code keeps a list apart from a text that reads the same", () => {
  const code = (operation: string, params: WranglerParams) =>
    wranglerPandasCode(
      runWranglerSteps(createWranglerTable(orders), [step(operation, params)])
    )
  expect(
    code("dropDuplicates", { columns: ["lines"], keep: "first" })
  ).toContain(
    'keys["lines"] = keys["lines"].map(nested_key, na_action="ignore")'
  )
  // a group's key comes back as the object it was
  const grouped = code("groupBy", {
    columns: ["customer"],
    aggregations: [{ column: "lines", function: "first" }],
  })
  expect(grouped).toContain('df["customer"].map(nested_key')
  expect(grouped).toContain('df["customer"].map(nested_value')
  expect(grouped).toContain('df["lines_first"].map(nested_value')
  expect(grouped).toContain("import json")
})

test("files write nested values", async () => {
  const table = createWranglerTable([{ v: { a: 1 } }, { v: [1, 2] }])
  expect(wranglerCsv(table)).toBe('v\r\n"{""a"":1}"\r\n"[1,2]"')
  expect(JSON.parse(wranglerJson(table))).toStrictEqual([
    { v: { a: 1 } },
    { v: [1, 2] },
  ])
  const bytes = await wranglerExcel([{ name: "Nested", table }])
  expect((await parseExcel(bytes.buffer))[0]!.data).toStrictEqual([
    { v: '{"a":1}' },
    { v: "[1,2]" },
  ])
})

async function renderOrders(props: Partial<DataWranglerProps> = {}) {
  const screen = await render(
    <DataWrangler
      aria-label="Orders"
      data={orders}
      locale="en-US"
      style={{ height: 800, width: 1150 }}
      {...props}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("columnheader", { name: "customer" }))
    .toBeVisible()
  const button = (name: string | RegExp) => screen.getByRole("button", { name })
  const path = screen.getByRole("navigation", { name: "Path" })
  return { screen, grid, button, path }
}

test("a nested cell opens as a table, goes deeper and comes back", async () => {
  const { screen, button, path } = await renderOrders()
  await expect
    .element(button("Open lines, row 1: 2 items"))
    .toHaveTextContent("[2 items]")
  await button("Open lines, row 1: 2 items").click()
  const lines = screen.getByRole("grid", { name: "lines, row 1" })
  await expect
    .element(lines.getByRole("gridcell", { name: "Lamp" }))
    .toBeVisible()
  await path.getByRole("button", { name: "Data" }).click()
  await expect.element(lines).not.toBeInTheDocument()

  await button("Open customer, row 1: 2 fields").click()
  await button("Open address: 1 field").click()
  await expect
    .element(
      screen
        .getByRole("grid", { name: "address" })
        .getByRole("gridcell", { name: "Oslo" })
    )
    .toBeVisible()
  // back one level, then all the way
  await path.getByRole("button", { name: "customer, row 1" }).click()
  await expect
    .element(screen.getByRole("grid", { name: "customer, row 1" }))
    .toBeVisible()
  await path.getByRole("button", { name: "Data" }).click()
  await expect.element(path).not.toBeInTheDocument()

  await button("Open lines, row 3: 2 items").click()
  await button("Open item 2: 2 items").click()
  await expect
    .element(
      screen
        .getByRole("grid", { name: "item 2" })
        .getByRole("gridcell", { name: "b" })
    )
    .toBeVisible()
})

test("Enter opens a nested cell and focus comes back to it", async () => {
  const { screen, grid, path } = await renderOrders()
  // the id cell, after the row number
  await grid.getByRole("gridcell", { name: "1", exact: true }).nth(1).click()
  await userEvent.keyboard("{ArrowRight}{Enter}")
  const customer = screen.getByRole("grid", { name: "customer, row 1" })
  await expect.element(customer).toBeVisible()
  await expect
    .poll(() => customer.element().contains(document.activeElement))
    .toBe(true)
  // the field names, then their values
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}{Enter}")
  await expect
    .element(screen.getByRole("grid", { name: "address" }))
    .toBeVisible()
  await path.getByRole("button", { name: "Data" }).click()
  await expect
    .poll(() => document.activeElement?.textContent)
    .toBe("{2 fields}")
})

test("typing, Delete, paste and fill leave a nested cell as it is", async () => {
  const onStepsChange = vi.fn()
  const { screen, grid, path } = await renderOrders({ onStepsChange })
  const cell = () =>
    grid.getByRole("gridcell", { name: "Open customer, row 1: 2 fields" })
  // the id cell beside it can be edited, so the keys do reach editing
  await grid.getByRole("gridcell", { name: "1", exact: true }).nth(1).click()
  await userEvent.keyboard("{ArrowRight}x{F2}{Delete}{Backspace}")
  await expect.element(screen.getByRole("textbox")).not.toBeInTheDocument()
  paste(cell().element(), "gone")
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}{Control>}d{/Control}")
  expect(onStepsChange).not.toHaveBeenCalled()
  await expect.element(path).not.toBeInTheDocument()
  // over both, only the plain cell takes the pasted text
  await grid.getByRole("gridcell", { name: "1", exact: true }).nth(1).click()
  paste(
    grid.getByRole("gridcell", { name: "1", exact: true }).nth(1).element(),
    "7\tgone"
  )
  await expect.poll(() => onStepsChange.mock.calls.length).toBe(1)
  const [steps] = onStepsChange.mock.calls[0] as [WranglerStep[]]
  expect(steps[0]!.params.cells).toMatchObject([{ column: "id" }])
  await expect.element(cell()).toBeVisible()
})

function paste(target: Element, value: string) {
  const clipboardData = new DataTransfer()
  clipboardData.setData("text/plain", value)
  target.dispatchEvent(
    new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData,
    })
  )
}

test("nested content has no tools, and going back keeps the level above", async () => {
  const { screen, grid, button, path } = await renderOrders()
  await screen
    .getByRole("searchbox", { name: "Search", exact: true })
    .fill("ana")
  await expect.element(screen.getByText("2 of 3 rows shown")).toBeVisible()
  ;(
    grid
      .getByRole("checkbox", { name: "Select row" })
      .first()
      .element() as HTMLElement
  ).click()
  await button("Open customer, row 1: 2 fields").click()
  expect(
    screen.getByLabelText("Search operations…").element().closest("[inert]")
  ).not.toBeNull()
  await path.getByRole("button", { name: "Data" }).click()
  await expect.element(screen.getByText("2 of 3 rows shown")).toBeVisible()
  await expect
    .element(screen.getByRole("region", { name: "Selection" }))
    .toMatchTextContent("1 row")
})
