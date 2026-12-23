import {
  applyWranglerSteps,
  builtInWranglerOperations,
  createWranglerTable,
  DataWrangler,
  diffWranglerTables,
  parseCsv,
  profileWranglerColumn,
  profileWranglerTable,
  runWranglerSteps,
  wranglerCsv,
  WranglerError,
  wranglerPandasCode,
  type DataWranglerProps,
  type WranglerOperation,
  type WranglerParams,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

const orders = [
  { customer: " Ana ", city: "Oslo", price: "10.5", quantity: 2 },
  { customer: "Bram", city: null, price: "n/a", quantity: 4 },
  { customer: "Chidi", city: "Lima", price: "30", quantity: null },
  { customer: "Bram", city: null, price: "n/a", quantity: 4 },
]

const step = (operation: string, params: WranglerParams): WranglerStep => ({
  id: `${operation}-${JSON.stringify(params)}`,
  operation,
  params,
})

const apply = (operation: string, params: WranglerParams, data = orders) =>
  applyWranglerSteps(data, [step(operation, params)])

const pandas = (...steps: WranglerStep[]) =>
  wranglerPandasCode(runWranglerSteps(createWranglerTable(orders), steps))

beforeEach(() => page.viewport(1200, 900))

test("steps run in order and leave the original rows alone", () => {
  const before = structuredClone(orders)
  const cleaned = applyWranglerSteps(orders, [
    step("dropDuplicates", { columns: [], keep: "first" }),
    step("trimText", { columns: ["customer"] }),
    step("changeType", { column: "price", type: "number" }),
    step("fillMissing", { column: "price", method: "mean" }),
    step("sort", { column: "price", direction: "descending" }),
  ])
  expect(cleaned).toEqual([
    { customer: "Chidi", city: "Lima", price: 30, quantity: null },
    { customer: "Bram", city: null, price: 20.25, quantity: 4 },
    { customer: "Ana", city: "Oslo", price: 10.5, quantity: 2 },
  ])
  expect(orders).toEqual(before)
})

test("sorting keeps missing values last in both directions", () => {
  for (const [direction, expected] of [
    ["ascending", [2, 4, 4, null]],
    ["descending", [4, 4, 2, null]],
  ] as const) {
    expect(
      apply("sort", { column: "quantity", direction }).map(
        (row) => row.quantity
      )
    ).toEqual(expected)
  }
})

test("grouping turns each group into one row, missing values included", () => {
  expect(
    apply("groupBy", {
      columns: ["city"],
      aggregations: [
        { column: "quantity", function: "sum" },
        { column: "customer", function: "distinct" },
      ],
    })
  ).toEqual([
    { city: "Lima", quantity_sum: 0, customer_distinct: 1 },
    { city: "Oslo", quantity_sum: 2, customer_distinct: 1 },
    { city: null, quantity_sum: 8, customer_distinct: 1 },
  ])
})

test("rounding sends halves to the even digit like pandas", () => {
  const rounded = applyWranglerSteps(
    [0.5, 1.5, 2.5, -0.5, 1.25].map((value) => ({ value })),
    [step("round", { columns: ["value"], decimals: 0 })]
  )
  expect(rounded.map((row) => row.value)).toEqual([0, 2, 2, 0, 1])
})

test.each([
  ["renameColumn", { column: "city", newName: "price" }, /already a column/],
  ["round", { columns: ["city"], decimals: 1 }, /text column/],
  ["filter", { column: "quantity", condition: "equals", value: "x" }, /number/],
  ["dropColumns", { columns: ["gone"] }, /no column "gone"/],
  ["nothing", {}, /no operation "nothing"/],
])("%s explains why it can't run", (operation, params, message) => {
  expect(() => apply(operation, params)).toThrow(WranglerError)
  expect(() => apply(operation, params)).toThrow(message)
})

test("a failed step stops the steps after it", () => {
  const table = createWranglerTable(orders)
  const [dropped, failed, skipped] = runWranglerSteps(table, [
    step("dropColumns", { columns: ["city"] }),
    step("uppercase", { columns: ["city"] }),
    step("dropColumns", { columns: ["price"] }),
  ])
  expect(failed).toMatchObject({ error: 'There is no column "city".' })
  expect(skipped).toMatchObject({ skipped: true, after: dropped!.after })
})

test("the pandas code does each step and escapes names and values", () => {
  expect(
    pandas(
      step("changeType", { column: "price", type: "number" }),
      step("roundDown", { columns: ["price"] }),
      step("findReplace", { column: "city", find: "o.", replacement: "\\1" }),
      step("filter", { column: "quantity", condition: "atLeast", value: "3" })
    )
  ).toBe(`import re
import numpy as np
import pandas as pd

def clean_data(df):
    # Change "price" to number
    df["price"] = pd.to_numeric(df["price"], errors="coerce")
    # Round down: "price"
    df["price"] = np.floor(df["price"])
    # Replace "o." with "\\1" in "city"
    df["city"] = df["city"].str.replace(re.escape("o."), lambda match: "\\\\1", case=False, regex=True)
    # Keep rows where "quantity" greater than or equal "3"
    df = df[df["quantity"] >= 3].copy()
    return df

df_clean = clean_data(df.copy())
`)
  const lines = pandas(
    step("renameColumn", {
      column: "city",
      newName: 'x"\nimport os',
    })
  ).split("\n")
  expect(lines).not.toContain("import os")
  expect(lines).toContain(
    '    df = df.rename(columns={"city": "x\\"\\nimport os"})'
  )
})

test("statistics describe a column and the table", () => {
  const table = createWranglerTable(
    [1, 2, 3, 4, null].map((value) => ({ value }))
  )
  const profile = profileWranglerColumn(table.columns[0]!)
  expect(profile).toMatchObject({
    count: 5,
    missing: 1,
    distinct: 4,
    min: 1,
    max: 4,
    numbers: {
      mean: 2.5,
      lowerQuartile: 1.75,
      median: 2.5,
      upperQuartile: 3.25,
    },
  })
  expect(profile.numbers!.standardDeviation).toBeCloseTo(1.29099, 5)
  expect(profileWranglerTable(createWranglerTable(orders))).toEqual({
    rows: 4,
    columns: 4,
    missingCells: 3,
    rowsWithMissing: 3,
    duplicateRows: 1,
  })
})

test("a diff keeps removed rows and columns in their old places", () => {
  const before = createWranglerTable(orders)
  const { after } = runWranglerSteps(before, [
    step("dropMissing", { columns: ["city"], how: "any" }),
    step("renameColumn", { column: "city", newName: "town" }),
    step("trimText", { columns: ["customer"] }),
  ]).at(-1)!
  const diff = diffWranglerTables(before, after)
  expect(diff.columns.map(({ name, change }) => [name, change])).toEqual([
    ["customer", "changed"],
    ["city", "removed"],
    ["town", "added"],
    ["price", undefined],
    ["quantity", undefined],
  ])
  expect(diff.rows.map((row) => [row.before, row.after])).toEqual([
    [0, 0],
    [1, -1],
    [2, 1],
    [3, -1],
  ])
  expect(diff.removedRows).toBe(2)
})

test("CSV is read with quotes, repeated names and missing fields, and written back", () => {
  const { data, columns } = parseCsv(
    '\uFEFFname,n,n,ok\r\n"Lamp, ""red""",1,2,True\r\n\r\n"two\nlines",,x,false\r\n'
  )
  expect(columns).toEqual([
    { name: "name", type: "text" },
    { name: "n", type: "number" },
    { name: "n.1", type: "text" },
    { name: "ok", type: "boolean" },
  ])
  expect(data).toEqual([
    { name: 'Lamp, "red"', n: 1, "n.1": "2", ok: true },
    { name: "two\nlines", n: null, "n.1": "x", ok: false },
  ])
  expect(wranglerCsv(createWranglerTable(data, columns))).toBe(
    'name,n,n.1,ok\r\n"Lamp, ""red""",1,2,true\r\n"two\nlines",,x,false'
  )
  expect(wranglerCsv(createWranglerTable([{ a: "=1+1", b: -5 }]))).toBe(
    "a,b\r\n'=1+1,-5"
  )
})

// These tests load no stylesheet, so a checkbox has no size to click on.
const toggle = (name: string) =>
  (page.getByRole("checkbox", { name }).element() as HTMLElement).click()

async function renderWrangler(props: Partial<DataWranglerProps> = {}) {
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
  const start = (name: string) =>
    screen.getByRole("button", { name, exact: true }).click()
  const status = screen.getByRole("status").first()
  return { screen, grid, start, status }
}

test("an operation previews its change, then becomes a step", async () => {
  const onStepsChange = vi.fn()
  const { screen, grid, start, status } = await renderWrangler({
    onStepsChange,
    defaultCodeOpen: true,
  })
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")

  await start("Drop duplicate rows")
  await expect.element(status).toMatchTextContent("1 row removed")
  await expect
    .poll(
      () => grid.element().querySelectorAll('[data-change="removed"]').length
    )
    .toBe(4)
  expect(onStepsChange).not.toHaveBeenCalled()

  await start("Apply")
  await expect.element(status).toMatchTextContent("3 rows × 4 columns")
  expect(onStepsChange).toHaveBeenCalledWith([
    {
      id: "step-1",
      operation: "dropDuplicates",
      params: { keep: "first" },
    },
  ])
  await expect
    .element(screen.getByRole("list", { name: "Cleaning steps" }))
    .toMatchTextContent("1. Drop duplicate rows")
  await expect
    .element(screen.getByRole("region", { name: "Generated pandas code" }))
    .toMatchTextContent('df.drop_duplicates(keep="first")')
  // the keyboard goes on in the operation search
  await expect
    .element(screen.getByRole("searchbox", { name: "Search operations…" }))
    .toHaveFocus()
})

test("discarding a preview changes nothing", async () => {
  const { screen, start, status } = await renderWrangler()
  await start("Drop duplicate rows")
  await expect.element(status).toMatchTextContent("1 row removed")
  await userEvent.keyboard("{Escape}")
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
  await expect
    .element(screen.getByText("Operations you apply are listed here."))
    .toBeVisible()
})

test("a changed cell shows its old and new value", async () => {
  const { screen, grid, start } = await renderWrangler()
  await start("Convert to uppercase")
  await expect
    .element(screen.getByRole("button", { name: "Apply" }))
    .toBeDisabled()
  toggle("city")
  const cell = grid.getByRole("gridcell", { name: "Oslo OSLO" })
  await expect.element(cell).toBeVisible()
  expect(cell.element().querySelector("del")?.textContent).toBe("Oslo")
  expect(cell.element().querySelector("ins")?.textContent).toBe("OSLO")
})

test("an operation that can't run says why and can't be applied", async () => {
  const { screen, start } = await renderWrangler()
  await start("Rename column")
  await screen
    .getByRole("combobox", { name: "Column", exact: true })
    .selectOptions("city")
  await screen.getByRole("textbox", { name: "New column name" }).fill("price")
  await expect
    .element(screen.getByRole("alert"))
    .toMatchTextContent('There is already a column "price".')
  await expect
    .element(screen.getByRole("button", { name: "Apply" }))
    .toBeDisabled()
})

const twoSteps: WranglerStep[] = [
  { id: "a", operation: "dropColumns", params: { columns: ["price"] } },
  {
    id: "b",
    operation: "filter",
    params: { column: "quantity", condition: "equals", value: "4" },
  },
]

test("editing an earlier step reruns the later ones", async () => {
  const { grid, start, status } = await renderWrangler({
    defaultSteps: twoSteps,
  })
  await expect.element(status).toMatchTextContent("2 rows × 3 columns")
  await start('Edit: Drop "price"')
  toggle("city")
  await start("Update step")
  await expect.element(status).toMatchTextContent("2 rows × 2 columns")
  await expect
    .element(grid.getByRole("columnheader", { name: "city" }))
    .not.toBeInTheDocument()
})

test("steps can be viewed, removed, undone and redone", async () => {
  const { screen, start, status } = await renderWrangler({
    defaultSteps: twoSteps,
  })
  const steps = screen.getByRole("list", { name: "Cleaning steps" })
  await steps.getByRole("button", { name: /^1\. Drop/ }).click()
  await expect.element(status).toMatchTextContent("1 column removed")
  await start("Original data")
  await expect.element(status).toMatchTextContent("Viewing the original data")
  await start("Back to latest")

  await start('Remove: Drop "price"')
  await expect.element(status).toMatchTextContent("2 rows × 4 columns")
  await start("Undo")
  await expect.element(status).toMatchTextContent("2 rows × 3 columns")
  await start("Redo")
  await expect.element(status).toMatchTextContent("2 rows × 4 columns")
})

test("a step that no longer works shows its error and skips the rest", async () => {
  const { screen, status } = await renderWrangler({
    defaultSteps: [
      { id: "a", operation: "dropColumns", params: { columns: ["gone"] } },
      ...twoSteps.slice(1),
    ],
  })
  const steps = screen.getByRole("list", { name: "Cleaning steps" })
  await expect.element(steps).toMatchTextContent('There is no column "gone".')
  await expect.element(steps).toMatchTextContent("Not run")
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
})

test("a column's menu starts an operation for that column", async () => {
  const { screen, grid } = await renderWrangler()
  await grid
    .getByRole("columnheader", { name: "city" })
    .click({ button: "right" })
  await screen.getByRole("menuitem", { name: "Sort and filter" }).click()
  await screen.getByRole("menuitem", { name: "Sort", exact: true }).click()
  await expect.element(screen.getByRole("form", { name: "Sort" })).toBeVisible()
  await expect
    .element(screen.getByRole("combobox", { name: "Column", exact: true }))
    .toHaveValue("city")
})

test("the summary shows the table, then the chosen column", async () => {
  const { screen, grid } = await renderWrangler()
  const panel = screen.getByRole("region", { name: "Data tools" })
  await expect.element(panel).toMatchTextContent("Duplicate rows1 (25%)")
  await grid.getByRole("button", { name: "quantity" }).click()
  await expect
    .element(panel.getByRole("combobox", { name: "Show" }))
    .toHaveDisplayValue("quantity")
  await expect.element(panel).toMatchTextContent("Missing1 (25%)")
  await expect.element(panel).toMatchTextContent("Mean3.3333")
})

test("operations can be searched, and your own added", async () => {
  const shout: WranglerOperation = {
    id: "shout",
    label: "Shout",
    category: "Mine",
    description: "Adds an exclamation mark to every city.",
    params: [],
    apply: (table) => ({
      ...table,
      columns: table.columns.map((column) =>
        column.name === "city"
          ? {
              ...column,
              values: column.values.map(
                (value) => value && `${String(value)}!`
              ),
            }
          : column
      ),
    }),
    describe: () => "Shout",
    toPandas: () => ['df["city"] = df["city"] + "!"'],
  }
  const operations = [...builtInWranglerOperations, shout]
  const { screen, grid, start } = await renderWrangler({ operations })
  await screen.getByRole("searchbox").fill("exclamation")
  await expect
    .element(screen.getByRole("button", { name: "Sort", exact: true }))
    .not.toBeInTheDocument()
  await start("Shout")
  await start("Apply")
  await expect
    .element(grid.getByRole("gridcell", { name: "Oslo!" }))
    .toBeVisible()
})

test("controlled steps only change when the consumer changes them", async () => {
  const onStepsChange = vi.fn()
  const { start, status } = await renderWrangler({
    steps: twoSteps,
    onStepsChange,
  })
  await start('Remove: Drop "price"')
  expect(onStepsChange).toHaveBeenCalledWith([twoSteps[1]])
  await expect.element(status).toMatchTextContent("2 rows × 3 columns")
})
