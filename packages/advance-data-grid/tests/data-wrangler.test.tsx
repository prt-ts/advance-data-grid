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
  suggestWranglerSteps,
  transposeWranglerTable,
  wranglerCsv,
  WranglerError,
  wranglerJson,
  wranglerPandasCode,
  type DataWranglerInstance,
  type DataWranglerProps,
  type WranglerOperation,
  type WranglerParams,
  type WranglerSheet,
  type WranglerSheetTable,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { parseExcel, wranglerExcel } from "@prt-ts/advance-data-grid/excel"
import { useState } from "react"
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

// a file with a title row above its real header
const report = parseCsv(
  "Sales 2024,,,\nwritten by Ana,,,\nitem,price,,price\nDesk,320,oak,300\nLamp,45,,40\n"
)
const promote = (params: WranglerParams) =>
  applyWranglerSteps(report.data, [step("useRowAsHeaders", params)], {
    columns: report.columns,
  })

test("a row becomes the column names, and goes with the rows above it", () => {
  expect(promote({ row: 2 })).toEqual([
    { item: "Desk", price: "320", "Unnamed: 2": "oak", "price.1": "300" },
    { item: "Lamp", price: "45", "Unnamed: 2": null, "price.1": "40" },
  ])
  expect(
    applyWranglerSteps(
      [
        { a: "name", b: "age" },
        { a: "Ana", b: "41" },
      ],
      [step("useRowAsHeaders", {})]
    )
  ).toEqual([{ name: "Ana", age: "41" }])
})

test("a kept old name is not taken by a header cell, and no column is lost", () => {
  expect(
    applyWranglerSteps(
      [
        { a: "b", b: "  ", c: "b" },
        { a: 1, b: 2, c: 3 },
      ],
      [step("useRowAsHeaders", { row: 1 })]
    )
  ).toEqual([{ "b.1": 1, b: 2, "b.2": 3 }])
})

test.each([
  [{ row: 9 }, /from 1 to 4/],
  [{ row: 0 }, /row number/],
  [{ row: 1.5 }, /row number/],
])("using %o as headers explains why it can't run", (params, message) => {
  expect(() => apply("useRowAsHeaders", params)).toThrow(message)
})

test("the pandas code takes a row as the headers", () => {
  const code = pandas(step("useRowAsHeaders", { row: 2 }))
  // reads any value, lists too, as the grid shows it
  expect(code).toContain("def as_text(value):")
  expect(code.slice(code.indexOf("def clean_data"))).toBe(`def clean_data(df):
    # Use row 2 as headers
    header = df.iloc[1].astype(object).map(as_text, na_action="ignore").fillna("").tolist()
    kept = {old for old, name in zip(df.columns, header) if not name.strip()}
    names = []
    for old, name in zip(df.columns, header):
        new = name if name.strip() else old
        copy = 0
        while name.strip() and (new in kept or new in names):
            copy += 1
            new = f"{name}.{copy}"
        names.append(new)
    df = df.iloc[2:].copy()
    df.columns = names
    return df

df_clean = clean_data(df.copy())
`)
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
    .toBe(6)
  expect(onStepsChange).not.toHaveBeenCalled()

  await start("Apply")
  await expect.element(status).toMatchTextContent("3 rows × 4 columns")
  expect(onStepsChange).toHaveBeenCalledWith(
    [
      {
        id: "step-1",
        operation: "dropDuplicates",
        params: { keep: "first" },
      },
    ],
    "data"
  )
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

test("the panel sums up the data and suggests what to fix", async () => {
  const { screen, start, status } = await renderWrangler()
  const panel = screen.getByRole("region", { name: "Data tools" })
  await expect.element(panel).toMatchTextContent("Duplicate rows1 (25%)")
  await expect.element(panel).toMatchTextContent("Missing values3 (19%)")
  await panel.getByRole("button", { name: /^Repeated rows/ }).click()
  await expect.element(status).toMatchTextContent("1 row removed")
  await start("Apply")
  await expect.element(status).toMatchTextContent("3 rows × 4 columns")
  await expect
    .element(panel.getByRole("button", { name: /^Repeated rows/ }))
    .not.toBeInTheDocument()
})

test("suggestions find text that hides numbers, dates, spaces and case", () => {
  const found = suggestWranglerSteps(
    createWranglerTable([
      { n: "1", day: "2024-01-02", name: "Ana ", same: "x", all: "a" },
      { n: "2", day: "2024-02-03", name: "ana", same: "x", all: null },
      { n: "3", day: "2024-03-04", name: "Bo", same: "x", all: "b" },
    ])
  )
  expect(found.map(({ kind, column }) => [kind, column])).toEqual([
    ["numbersAsText", "n"],
    ["datesAsText", "day"],
    ["extraSpaces", "name"],
    ["mixedCase", "name"],
    ["oneValue", "same"],
    ["missingValues", "all"],
  ])
})

test("a clicked column opens its analysis, which can change the column", async () => {
  const { screen, grid, start, status } = await renderWrangler()
  await grid.getByRole("columnheader", { name: "quantity" }).click()
  const analysis = screen.getByRole("region", { name: "Analysis of quantity" })
  await expect.element(analysis).toMatchTextContent("Missing1 (25%)")
  await expect.element(analysis).toMatchTextContent("Mean3.3333")

  await analysis.getByRole("button", { name: "Previous column" }).click()
  const price = screen.getByRole("region", { name: "Analysis of price" })
  await expect.element(price).toBeVisible()
  // the grid follows
  await expect
    .element(grid.getByRole("columnheader", { name: "price" }))
    .toHaveAttribute("aria-selected", "true")
  await price.getByRole("button", { name: "Remove" }).click()
  await expect.element(status).toMatchTextContent("4 rows × 3 columns")
  await expect.element(price).not.toBeInTheDocument()

  await start("Undo")
  await expect.element(price).toBeVisible()
  await start("Close analysis")
  await grid.getByRole("columnheader", { name: "quantity" }).click()
  await expect.element(analysis).not.toBeInTheDocument()
  await start("Analysis")
  await expect.element(analysis).toBeVisible()
})

test("the View switches show charts and code", async () => {
  const { screen, grid, start } = await renderWrangler()
  const header = grid.getByRole("columnheader", { name: "quantity" })
  const chart = grid.getByRole("img", { name: /^Distribution of quantity/ })
  await expect.element(header).toBeVisible()
  await expect.element(chart).not.toBeInTheDocument()
  await start("View")
  const flip = (name: string) =>
    (screen.getByRole("switch", { name }).element() as HTMLElement).click()
  await expect
    .element(screen.getByRole("switch", { name: "Data tools" }))
    .toBeChecked()
  flip("Charts in column headers")
  flip("Generated pandas code")
  await expect.element(chart).toBeInTheDocument()
  await expect
    .element(screen.getByRole("region", { name: "Generated pandas code" }))
    .toMatchTextContent("def clean_data(df):")
})

test("checked rows can be removed, as a step that undoes", async () => {
  const { screen, grid, start, status } = await renderWrangler({
    defaultCodeOpen: true,
  })
  const boxes = grid.getByRole("checkbox", { name: "Select row" })
  ;(boxes.nth(1).element() as HTMLElement).click()
  ;(boxes.nth(3).element() as HTMLElement).click()
  const selection = screen.getByRole("region", { name: "Selection" })
  await expect.element(selection).toMatchTextContent("2 rows")
  await start("Remove rows")
  await expect.element(status).toMatchTextContent("2 rows × 4 columns")
  await expect
    .element(screen.getByRole("region", { name: "Generated pandas code" }))
    .toMatchTextContent('df = df.drop(index=[1, 3], errors="ignore")')
  await expect.element(selection).not.toBeInTheDocument()
  // it has no form to edit
  await expect
    .element(screen.getByRole("button", { name: /^Edit: Remove 2/ }))
    .not.toBeInTheDocument()
  await start("Undo")
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
})

test("whole columns can be removed", async () => {
  const { screen, grid, start, status } = await renderWrangler()
  await grid.getByRole("columnheader", { name: "city" }).click()
  await grid
    .getByRole("columnheader", { name: "price" })
    .click({ modifiers: ["Shift"] })
  await expect
    .element(screen.getByRole("region", { name: "Selection" }))
    .toMatchTextContent("2 columns")
  await start("Remove columns")
  await expect.element(status).toMatchTextContent("4 rows × 2 columns")
})

test("a selection becomes a sheet of its own, with its own steps", async () => {
  const onSheetsChange = vi.fn()
  const { screen, grid, start, status } = await renderWrangler({
    onSheetsChange,
  })
  await grid.getByRole("columnheader", { name: "city" }).click()
  await start("Extract to new sheet")
  await expect.element(status).toMatchTextContent("4 rows × 1 column")
  expect(onSheetsChange).toHaveBeenCalledWith([
    expect.objectContaining({ id: "data" }),
    {
      id: "Data extract",
      name: "Data extract",
      columns: [{ name: "city", type: "text" }],
      data: orders.map(({ city }) => ({ city })),
      steps: [],
    },
  ])
  await start("Drop duplicate rows")
  await start("Apply")
  await expect.element(status).toMatchTextContent("3 rows × 1 column")

  await screen.getByRole("tab", { name: "Data", exact: true }).click()
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
  await expect
    .element(screen.getByRole("button", { name: "Undo" }))
    .toBeDisabled()
  await screen.getByRole("tab", { name: "Data extract" }).click()
  await expect.element(status).toMatchTextContent("3 rows × 1 column")

  await start("Remove sheet: Data extract")
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
  await expect
    .element(screen.getByRole("tab", { name: /extract/ }))
    .not.toBeInTheDocument()
})

test("transposing swaps rows and columns", async () => {
  const { grid, start, status } = await renderWrangler()
  const boxes = grid.getByRole("checkbox", { name: "Select row" })
  ;(boxes.nth(1).element() as HTMLElement).click()
  ;(boxes.nth(2).element() as HTMLElement).click()
  await start("Transpose to new sheet")
  // the customers name the columns
  await expect.element(status).toMatchTextContent("3 rows × 3 columns")
  await expect
    .element(grid.getByRole("columnheader", { name: "Chidi" }))
    .toBeVisible()

  const plain = transposeWranglerTable(
    createWranglerTable([
      { a: 1, b: 2 },
      { a: 1, b: 3 },
    ])
  )
  expect(plain.data).toEqual([
    { column: "a", "row 1": 1, "row 2": 1 },
    { column: "b", "row 1": 2, "row 2": 3 },
  ])
})

test("search hides rows without changing the data", async () => {
  const { screen, grid, start, status } = await renderWrangler()
  await screen
    .getByRole("searchbox", { name: "Search", exact: true })
    .fill("lima")
  await expect.element(screen.getByText("1 of 4 rows shown")).toBeVisible()
  await expect
    .element(grid.getByRole("gridcell", { name: "Oslo" }))
    .not.toBeInTheDocument()
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
  await start("Clear search and filters")
  await expect
    .element(grid.getByRole("gridcell", { name: "Oslo" }))
    .toBeVisible()
})

test("several sheets keep their own steps, and export together", async () => {
  const excel = vi.fn()
  const { screen, status, start } = await renderWrangler({
    data: undefined,
    sheets: [
      { name: "Orders", data: orders, steps: twoSteps },
      { name: "Cities", data: [{ city: "Oslo", big: true }] },
    ],
    excel,
  })
  await expect.element(status).toMatchTextContent("2 rows × 3 columns")
  await screen.getByRole("tab", { name: "Cities" }).click()
  await expect.element(status).toMatchTextContent("1 row × 2 columns")
  await start("Export")
  await screen.getByRole("menuitem", { name: "Excel, all sheets" }).click()
  const [sheets, options] = excel.mock.calls[0] as [
    WranglerSheetTable[],
    unknown,
  ]
  expect(options).toEqual({ fileName: "cleaned.xlsx" })
  expect(sheets.map(({ name, table }) => [name, table.rowIds.length])).toEqual([
    ["Orders", 2],
    ["Cities", 1],
  ])
})

test("a sheet keeps its open form while another is shown", async () => {
  const { screen, status, start } = await renderWrangler({
    data: undefined,
    sheets: [
      { name: "Orders", data: orders },
      { name: "Cities", data: [{ city: "Oslo" }, { city: "Oslo" }] },
    ],
  })
  await start("Drop columns")
  toggle("price")
  await expect.element(status).toMatchTextContent("1 column removed")
  await screen.getByRole("tab", { name: "Cities" }).click()
  await expect.element(status).toMatchTextContent("2 rows × 1 column")
  await start("Drop duplicate rows")
  await expect.element(status).toMatchTextContent("1 row removed")
  await screen.getByRole("tab", { name: "Orders" }).click()
  await expect.element(status).toMatchTextContent("1 column removed")
  await start("Apply")
  await expect.element(status).toMatchTextContent("4 rows × 3 columns")
})

test("the Raw JSON tab shows the rows", async () => {
  const { screen } = await renderWrangler()
  await screen.getByRole("tab", { name: "Raw JSON" }).click()
  await expect
    .element(screen.getByRole("region", { name: "Raw JSON" }))
    .toMatchTextContent('"city": "Oslo"')
  expect(
    JSON.parse(
      wranglerJson(createWranglerTable([{ on: new Date(2024, 1, 3), n: 1 }]))
    )
  ).toEqual([{ on: "2024-02-03", n: 1 }])
})

test("Excel files are read and written with their types", async () => {
  const bytes = await wranglerExcel([
    {
      name: "Q1/Q2: sales",
      table: createWranglerTable([
        { item: "Desk", price: 1.5, on: new Date(2024, 1, 3), ok: true },
        { item: null, price: 2, on: null, ok: false },
      ]),
    },
    { name: "Empty", table: createWranglerTable([]) },
  ])
  const sheets = await parseExcel(bytes.buffer)
  expect(sheets).toEqual([
    {
      name: "Q1_Q2_ sales",
      columns: ["item", "price", "on", "ok"].map((name) => ({ name })),
      data: [
        { item: "Desk", price: 1.5, on: new Date(2024, 1, 3), ok: true },
        { item: null, price: 2, on: null, ok: false },
      ],
    },
  ])
})

test("a column chosen beside the JSON is selected when the grid returns", async () => {
  const { screen, grid } = await renderWrangler()
  await grid.getByRole("columnheader", { name: "price" }).click()
  await screen.getByRole("tab", { name: "Raw JSON" }).click()
  await screen.getByRole("button", { name: "Next column" }).click()
  await screen.getByRole("tab", { name: "Grid" }).click()
  await expect
    .element(grid.getByRole("columnheader", { name: "quantity" }))
    .toHaveAttribute("aria-selected", "true")
  await expect
    .element(screen.getByRole("region", { name: "Analysis of quantity" }))
    .toBeVisible()
})

test("a form opens the section it is in", async () => {
  const { screen, start } = await renderWrangler()
  const section = screen
    .getByRole("searchbox", { name: "Search operations…" })
    .element()
    .closest("details")!
  section.open = false
  await screen.getByRole("button", { name: /^Repeated rows/ }).click()
  await expect
    .element(screen.getByRole("form", { name: "Drop duplicate rows" }))
    .toBeVisible()
  await start("Apply")
})

test("sheets can be held by the app", async () => {
  function App() {
    const [sheets, setSheets] = useState<readonly WranglerSheet[]>([
      { name: "Orders", data: orders, steps: twoSteps },
    ])
    return (
      <>
        <output>
          {sheets.map((sheet) => sheet.steps?.length ?? 0).join()}
        </output>
        <DataWrangler
          aria-label="Orders"
          sheets={sheets}
          onSheetsChange={setSheets}
          style={{ height: 800, width: 1150 }}
        />
      </>
    )
  }
  const screen = await render(<App />)
  const click = (name: string) =>
    screen.getByRole("button", { name, exact: true }).click()
  await click('Remove: Drop "price"')
  await screen.getByRole("columnheader", { name: "city" }).click()
  await click("Extract to new sheet")
  const tabs = screen.getByRole("tablist", { name: "Sheets" }).getByRole("tab")
  await expect.element(tabs.nth(1)).toMatchTextContent("Orders extract")
  expect(tabs.elements()).toHaveLength(2)
  // the first sheet's steps as they are now, not as it started
  await expect.element(screen.getByText("1,0")).toBeVisible()
  await click("Remove sheet: Orders extract")
  await expect
    .element(screen.getByText("1", { exact: true }).first())
    .toBeVisible()
  await expect.element(tabs.first()).not.toBeInTheDocument()
})

const book: WranglerSheet[] = [
  { name: "Orders", data: orders },
  { id: "c1", name: "Cities", data: [{ city: "Oslo" }] },
]

const sheetTab = (screen: Awaited<ReturnType<typeof render>>, name: string) =>
  screen.getByRole("tablist", { name: "Sheets" }).getByRole("tab", { name })

test("opens on the named sheet, and others can still be chosen", async () => {
  const screen = await render(
    <DataWrangler
      aria-label="Orders"
      sheets={book}
      defaultSheet="Cities"
      style={{ height: 800, width: 1150 }}
    />
  )
  await expect
    .element(sheetTab(screen, "Cities"))
    .toHaveAttribute("aria-selected", "true")
  await expect
    .element(screen.getByRole("columnheader", { name: "price" }))
    .not.toBeInTheDocument()

  await sheetTab(screen, "Orders").click()
  await expect
    .element(sheetTab(screen, "Orders"))
    .toHaveAttribute("aria-selected", "true")
  await expect
    .element(screen.getByRole("columnheader", { name: "price" }))
    .toBeVisible()
})

test("an unknown sheet name opens the first sheet", async () => {
  const screen = await render(
    <DataWrangler
      aria-label="Orders"
      sheets={book}
      defaultSheet="Invoices"
      style={{ height: 800, width: 1150 }}
    />
  )
  await expect
    .element(sheetTab(screen, "Orders"))
    .toHaveAttribute("aria-selected", "true")
})

test("a column of one row can be selected", async () => {
  const { screen, grid } = await renderWrangler({ data: orders.slice(0, 1) })
  await grid.getByRole("columnheader", { name: "city" }).click()
  await expect
    .element(screen.getByRole("region", { name: "Analysis of city" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("region", { name: "Selection" }))
    .toMatchTextContent("1 column")
})

test("changing a column's type clears its filter", async () => {
  let wrangler!: DataWranglerInstance
  const { screen, grid } = await renderWrangler({
    data: [{ p: "10" }, { p: "210" }, { p: "3", customer: "x" }],
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  await screen.getByRole("button", { name: "Filters" }).click()
  const box = grid.getByRole("textbox").first()
  await box.fill("10")
  await expect.element(screen.getByText("2 of 3 rows shown")).toBeVisible()
  wrangler.applyOperation("changeType", { column: "p", type: "number" })
  await expect
    .element(screen.getByText("2 of 3 rows shown"))
    .not.toBeInTheDocument()
  await expect
    .poll(() =>
      [...grid.element().querySelectorAll("input")]
        .filter((input) => input.type !== "checkbox")
        .map((input) => input.value)
        .join("")
    )
    .toBe("")
})

test("keeping a value works for dates with a time", async () => {
  const on = new Date(2024, 1, 3, 14, 30, 5, 255)
  const { screen, grid, start, status } = await renderWrangler({
    data: [
      { on, customer: "a" },
      { on: new Date(on), customer: "b" },
      { on: new Date(2024, 1, 3), customer: "" },
    ],
  })
  await grid.getByRole("columnheader", { name: "on" }).click()
  await screen.getByRole("button", { name: /^2024-02-03T14:30:05/ }).click()
  await expect.element(status).toMatchTextContent("1 row removed")
  await expect
    .element(screen.getByLabelText("Value", { exact: true }))
    .toHaveValue("2024-02-03T14:30:05.255")
  await start("Apply")
  await expect.element(status).toMatchTextContent("2 rows × 2 columns")
})

test("calls in one event handler build on each other", async () => {
  let wrangler!: DataWranglerInstance
  const { screen, status } = await renderWrangler({
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  const first = wrangler
  first.applyOperation("dropColumns", { columns: ["price"] })
  first.applyOperation("dropColumns", { columns: ["city"] })
  await expect.element(status).toMatchTextContent("4 rows × 2 columns")
  expect(wrangler.steps.map(({ id }) => id)).toEqual(["step-1", "step-2"])
  const second = wrangler
  second.addSheet({ name: "constructor", data: orders })
  second.addSheet({ name: "constructor", data: orders })
  await expect
    .element(screen.getByRole("tab", { name: "constructor 2" }))
    .toBeVisible()
  expect(wrangler.sheets).toHaveLength(3)
  await screen.getByRole("tab", { name: "constructor", exact: true }).click()
  await expect.element(status).toMatchTextContent("4 rows × 4 columns")
})

test("the keyboard stays in the wrangler when its button goes away", async () => {
  const { screen, grid } = await renderWrangler()
  await grid.getByRole("columnheader", { name: "city" }).click()
  ;(
    screen
      .getByRole("button", { name: "Close analysis" })
      .element() as HTMLElement
  ).focus()
  await userEvent.keyboard("{Enter}")
  await expect
    .poll(() => grid.element().contains(document.activeElement))
    .toBe(true)
  ;(
    screen
      .getByRole("button", { name: "Extract to new sheet" })
      .element() as HTMLElement
  ).focus()
  await userEvent.keyboard("{Enter}")
  await expect
    .element(screen.getByRole("tab", { name: "Data extract" }))
    .toBeVisible()
  await expect
    .poll(() => grid.element().contains(document.activeElement))
    .toBe(true)
})

test("small numbers keep their digits", async () => {
  const { screen, grid } = await renderWrangler({
    data: [0.00001, 0.00002, 0.00003].map((n) => ({ n, customer: "a" })),
  })
  await grid.getByRole("columnheader", { name: "n", exact: true }).click()
  await expect
    .element(screen.getByRole("region", { name: "Analysis of n" }))
    .toMatchTextContent("Mean0.00002")
})

test("files keep every row and field, and sheet names Excel allows", async () => {
  const table = createWranglerTable([{ a: "x" }, { a: null }, { a: "y" }])
  expect(parseCsv(wranglerCsv(table)).data).toEqual([
    { a: "x" },
    { a: null },
    { a: "y" },
  ])
  expect(parseCsv("a,b\n1,2,3").data).toEqual([{ a: 1, b: 2, "Unnamed: 2": 3 }])
  const bytes = await wranglerExcel([
    { name: `${"x".repeat(30)}'y`, table },
    { name: "History", table },
  ])
  const sheets = await parseExcel(bytes.buffer)
  expect(sheets.map(({ name }) => name)).toEqual([
    `${"x".repeat(30)}_`,
    "History_",
  ])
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
  await screen
    .getByRole("searchbox", { name: "Search operations…" })
    .fill("exclamation")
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
  expect(onStepsChange).toHaveBeenCalledWith([twoSteps[1]], "data")
  await expect.element(status).toMatchTextContent("2 rows × 3 columns")
})

test("files keep milliseconds and empty rows", async () => {
  const at = new Date(2024, 1, 3, 4, 5, 6, 789)
  const table = createWranglerTable([{ at }, { at: null }, { at }])
  const data = [{ at }, { at: null }, { at }]
  const bytes = await wranglerExcel([{ name: "Log", table }])
  expect((await parseExcel(bytes.buffer))[0]?.data).toEqual(data)
  expect(JSON.parse(wranglerJson(table))[0].at).toBe("2024-02-03T04:05:06.789")
  expect(wranglerCsv(table)).toBe(
    'at\r\n2024-02-03T04:05:06.789\r\n""\r\n2024-02-03T04:05:06.789'
  )
})

test("suggestions count every value and lead to a fix that works", () => {
  const spaced = createWranglerTable(
    Array.from({ length: 5_001 }, () => ({ word: " a" }))
  )
  expect(suggestWranglerSteps(spaced)).toContainEqual(
    expect.objectContaining({ kind: "extraSpaces", count: 5_001 })
  )
  // capitalizing would leave " Ana" and "ana" different
  expect(
    suggestWranglerSteps(
      createWranglerTable([{ word: " Ana" }, { word: "ana" }])
    ).map(({ kind }) => kind)
  ).toEqual(["extraSpaces"])
  let rows: Record<string, unknown>[] = [" Ana", "ana", "ANA", "Bo"].map(
    (word) => ({ word })
  )
  for (const kind of ["mixedCase", "extraSpaces", "mixedCase"]) {
    const found = suggestWranglerSteps(createWranglerTable(rows)).find(
      (item) => item.kind === kind
    )
    if (found) rows = applyWranglerSteps(rows, [{ id: "a", ...found }])
  }
  const kinds = suggestWranglerSteps(createWranglerTable(rows)).map(
    ({ kind }) => kind
  )
  expect(kinds).not.toContain("mixedCase")
  expect(kinds).not.toContain("extraSpaces")
})

test("nothing is applied after a failed step", async () => {
  let wrangler!: DataWranglerInstance
  const { grid, screen } = await renderWrangler({
    defaultSteps: [step("dropColumns", { columns: ["gone"] })],
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  expect(wrangler.applyOperation("dropRows", { rows: [0] })).toBe(false)
  expect(wrangler.steps).toHaveLength(1)
  await grid.getByRole("columnheader", { name: "price" }).click()
  await expect
    .element(screen.getByRole("button", { name: "Remove columns" }))
    .toBeDisabled()
})

test("a form and the sheets can be read in the handler that changed them", async () => {
  let wrangler!: DataWranglerInstance
  const { screen } = await renderWrangler({
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  const first = wrangler
  first.applyOperation("dropColumns", { columns: ["price"] })
  first.addSheet({ name: "More", data: orders })
  expect(
    first.getSheetTables().map(({ table }) => table.columns.length)
  ).toEqual([3, 4])
  await expect.poll(() => wrangler.activeSheetId).toBe("More")
  const second = wrangler
  second.startOperation("dropColumns")
  second.setDraftParams({ columns: ["city"] })
  await expect
    .element(screen.getByRole("form", { name: "Drop columns" }))
    .toBeVisible()
  expect(wrangler.draft?.params).toEqual({ columns: ["city"] })
})

test("infinity can't be kept, as the form can't hold it", async () => {
  const { screen, grid } = await renderWrangler({
    data: [
      { customer: "a", size: Infinity },
      { customer: "b", size: 2 },
    ],
  })
  await grid.getByRole("columnheader", { name: "size" }).click()
  const analysis = screen.getByRole("region", { name: "Analysis of size" })
  await expect
    .element(analysis.getByRole("button", { name: /2/ }).first())
    .toBeVisible()
  await expect
    .element(analysis.getByRole("button", { name: /∞/ }))
    .toBeDisabled()
})

test("Raw JSON shows the viewed step, in the panel of its tab", async () => {
  const { screen, start } = await renderWrangler({
    defaultSteps: [step("dropColumns", { columns: ["price"] })],
  })
  const tab = screen.getByRole("tab", { name: "Raw JSON" })
  await tab.click()
  const panel = screen.getByRole("tabpanel", { name: "Raw JSON" })
  await expect.element(panel).toMatchTextContent('"city"')
  expect(panel.element().textContent).not.toContain('"price"')
  await expect.element(tab).toHaveAttribute("aria-controls", panel.element().id)
  await start("Original data")
  await expect.element(panel).toMatchTextContent('"price"')
})

test("sheet tabs name the panel they control", async () => {
  const { screen } = await renderWrangler({
    data: undefined,
    sheets: [
      { name: "One", data: orders },
      { name: "Two", data: orders },
    ],
  })
  const tab = screen.getByRole("tab", { name: "Two" })
  await tab.click()
  const panel = screen.getByRole("tabpanel", { name: "Two" })
  await expect.element(panel).toBeVisible()
  await expect.element(tab).toHaveAttribute("aria-controls", panel.element().id)
})

test("several selected columns stay selected after a look at the JSON", async () => {
  const { screen, grid } = await renderWrangler()
  await grid.getByRole("columnheader", { name: "city" }).click()
  await grid
    .getByRole("columnheader", { name: "price" })
    .click({ modifiers: ["ControlOrMeta"] })
  const remove = screen.getByRole("region", { name: "Selection" })
  await expect.element(remove).toMatchTextContent("2 columns")
  await screen.getByRole("tab", { name: "Raw JSON" }).click()
  await screen.getByRole("tab", { name: "Grid" }).click()
  await expect
    .element(grid.getByRole("columnheader", { name: "city" }))
    .toBeVisible()
  await expect.element(remove).toMatchTextContent("2 columns")
})

const twoSheets = [
  { name: "Orders", data: orders },
  { name: "Cities", data: [{ city: "Oslo" }] },
]

test("original sheets can be removed only when the app allows it", async () => {
  const locked = await renderWrangler({
    data: undefined,
    sheets: twoSheets,
  })
  await expect
    .element(locked.screen.getByRole("tab", { name: "Orders" }))
    .toBeVisible()
  expect(
    locked.screen.getByRole("button", { name: /^Remove sheet/ }).elements()
  ).toHaveLength(0)
  await locked.screen.unmount()

  const onSheetsChange = vi.fn()
  const { screen, start, status } = await renderWrangler({
    data: undefined,
    sheets: twoSheets,
    removableSheets: true,
    onSheetsChange,
  })
  await start("Remove sheet: Orders")
  await expect.element(status).toMatchTextContent("1 row × 1 column")
  expect(onSheetsChange).toHaveBeenCalledExactlyOnceWith([
    { id: "Cities", name: "Cities", data: [{ city: "Oslo" }], steps: [] },
  ])
  // the last sheet stays
  expect(screen.getByRole("tab", { name: "Cities" }).elements()).toHaveLength(0)
  expect(
    screen.getByRole("button", { name: /^Remove sheet/ }).elements()
  ).toHaveLength(0)
})

test("the app can remove any sheet from code, but never the last one", async () => {
  const onSheetsChange = vi.fn()
  let wrangler!: DataWranglerInstance
  const { status } = await renderWrangler({
    data: undefined,
    sheets: twoSheets,
    onSheetsChange,
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  expect(wrangler.sheets.map((sheet) => sheet.removable)).toEqual([
    false,
    false,
  ])
  wrangler.removeSheet("Orders")
  // a second call in the same handler sees the first
  wrangler.removeSheet("Cities")
  expect(wrangler.getSheetTables().map(({ name }) => name)).toEqual(["Cities"])
  await expect.element(status).toMatchTextContent("1 row × 1 column")
  expect(onSheetsChange).toHaveBeenCalledExactlyOnceWith([
    expect.objectContaining({ id: "Cities" }),
  ])
  expect(wrangler.sheets).toEqual([
    {
      id: "Cities",
      name: "Cities",
      added: false,
      removable: false,
      rowCount: 1,
      changed: false,
      failed: false,
    },
  ])
})

test("a new sheet doesn't take the name of a removed original", async () => {
  let wrangler!: DataWranglerInstance
  await renderWrangler({
    data: undefined,
    sheets: twoSheets,
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  wrangler.removeSheet("Cities")
  wrangler.addSheet({ name: "Cities", data: orders })
  await expect
    .poll(() => wrangler.sheets.map(({ name }) => name))
    .toEqual(["Orders", "Cities 2"])
})

test("the single table of `data` can be removed once there is another sheet", async () => {
  const onSheetsChange = vi.fn()
  const { grid, start, status, screen } = await renderWrangler({
    removableSheets: true,
    onSheetsChange,
  })
  await grid.getByRole("columnheader", { name: "city" }).click()
  await start("Extract to new sheet")
  await screen.getByRole("tab", { name: "Data", exact: true }).click()
  await start("Remove sheet: Data")
  await expect.element(status).toMatchTextContent("4 rows × 1 column")
  expect(onSheetsChange).toHaveBeenLastCalledWith([
    expect.objectContaining({ id: "Data extract" }),
  ])
})

test("an app that holds the sheets can bring a removed one back", async () => {
  function App() {
    const [sheets, setSheets] = useState<readonly WranglerSheet[]>(twoSheets)
    return (
      <>
        <button type="button" onClick={() => setSheets(twoSheets)}>
          Restore
        </button>
        <DataWrangler
          aria-label="Orders"
          sheets={sheets}
          removableSheets
          onSheetsChange={setSheets}
          style={{ height: 800, width: 1150 }}
        />
      </>
    )
  }
  const screen = await render(<App />)
  await screen.getByRole("button", { name: "Remove sheet: Orders" }).click()
  await expect
    .element(screen.getByRole("tab", { name: "Orders" }))
    .not.toBeInTheDocument()
  await screen.getByRole("button", { name: "Restore" }).click()
  await expect
    .element(screen.getByRole("tab", { name: "Orders" }))
    .toBeVisible()
})

test("a removal that runs late leaves the user on the sheet they moved to", async () => {
  let wrangler!: DataWranglerInstance
  const { screen } = await renderWrangler({
    data: undefined,
    sheets: [...twoSheets, { name: "Stock", data: orders }],
    actions: (instance) => {
      wrangler = instance
      return null
    },
  })
  // held by the app while it saves the shown sheet
  const before = wrangler
  await screen.getByRole("tab", { name: "Stock" }).click()
  before.removeSheet("Orders")
  await expect
    .element(screen.getByRole("tab", { name: "Orders" }))
    .not.toBeInTheDocument()
  await expect
    .element(screen.getByRole("tab", { name: "Stock" }))
    .toHaveAttribute("aria-selected", "true")
})

test("using a row as headers is previewed, edited and undone", async () => {
  const { screen, grid, start, status } = await renderWrangler({
    data: [
      { customer: "Orders export", "Unnamed: 1": null },
      { customer: "name", "Unnamed: 1": "town" },
      { customer: "Ana", "Unnamed: 1": "Oslo" },
    ],
  })
  const header = (name: string) =>
    grid.getByRole("columnheader", { name, exact: true })

  await start("Use a row as headers")
  // the first row, until another is chosen
  await expect.element(status).toMatchTextContent("1 row removed")
  await expect.element(header("Orders export")).toBeVisible()

  await screen.getByRole("spinbutton", { name: "Row", exact: true }).fill("2")
  await expect.element(status).toMatchTextContent("2 rows removed")
  await expect.element(header("town")).toBeVisible()
  await start("Apply")
  await expect.element(status).toMatchTextContent("1 row × 2 columns")

  await start("Edit: Use row 2 as headers")
  await screen.getByRole("spinbutton", { name: "Row", exact: true }).fill("1")
  await start("Update step")
  await expect.element(status).toMatchTextContent("2 rows × 2 columns")

  await start("Undo")
  await expect.element(status).toMatchTextContent("1 row × 2 columns")
  await start("Undo")
  await expect.element(status).toMatchTextContent("3 rows × 2 columns")
})

const describedSteps = () =>
  page
    .getByRole("button", { name: /^Remove: / })
    .elements()
    .map((button) =>
      button.getAttribute("aria-label")!.slice("Remove: ".length)
    )

async function typeInCell(
  grid: ReturnType<typeof page.getByRole>,
  shown: string,
  typed: string
) {
  await grid
    .getByRole("gridcell", { name: shown, exact: true })
    .first()
    .dblClick()
  const input = page.getByRole("textbox").and(grid.getByRole("textbox"))
  await input.fill(typed)
  await userEvent.keyboard("{Enter}")
}

test("editing a cell adds a step, and a typed number stays a number", async () => {
  const before = structuredClone(orders)
  const onStepsChange = vi.fn()
  const { grid, start } = await renderWrangler({
    onStepsChange,
    defaultCodeOpen: true,
  })
  await typeInCell(grid, "Oslo", "Bergen")
  await expect
    .element(grid.getByRole("gridcell", { name: "Bergen" }))
    .toBeVisible()
  const typed = grid.getByRole("gridcell", { name: "40", exact: true })
  await typeInCell(grid, "4", "40")
  await expect.element(typed).toBeVisible()
  expect(describedSteps()).toEqual([
    'Change "city" from "Oslo" to "Bergen"',
    'Change "quantity" from "4" to "40"',
  ])
  const steps = onStepsChange.mock.lastCall![0] as WranglerStep[]
  const cleaned = applyWranglerSteps(orders, steps)
  expect(cleaned.map((row) => [row.city, row.quantity])).toEqual([
    ["Bergen", 2],
    [null, 40],
    ["Lima", null],
    [null, 4],
  ])
  expect(orders).toEqual(before)
  await start("Undo")
  await expect.element(typed).not.toBeInTheDocument()
  expect(describedSteps()).toHaveLength(1)
})

test("the grid's undo and redo keys step through Cleaning Steps", async () => {
  const { grid, screen } = await renderWrangler()
  const press = (keys: string) =>
    userEvent.keyboard(`{ControlOrMeta>}${keys}{/ControlOrMeta}`)
  await typeInCell(grid, "Oslo", "Bergen")
  await expect.poll(() => describedSteps().length).toBe(1)
  await grid.getByRole("gridcell", { name: "Bergen" }).click()
  await press("z")
  await expect.poll(() => describedSteps().length).toBe(0)
  await press("{Shift>}z{/Shift}")
  await expect.poll(() => describedSteps().length).toBe(1)
  await press("z")
  await expect.poll(() => describedSteps().length).toBe(0)
  await press("y")
  await expect.poll(() => describedSteps().length).toBe(1)

  // a text field undoes its own typing
  await screen.getByRole("searchbox").first().fill("Bergen")
  await press("z")
  expect(describedSteps()).toHaveLength(1)
})

test("an edit follows its row through earlier sorting and removal", () => {
  const edit = step("editCells", {
    cells: [{ row: 2, column: "city", value: "Cusco", was: "Lima" }],
  })
  const sorted = step("sort", { column: "price", direction: "ascending" })
  const run = (...steps: WranglerStep[]) =>
    applyWranglerSteps(orders, steps).map((row) => [row.customer, row.city])
  expect(run(sorted, edit)).toContainEqual(["Chidi", "Cusco"])
  expect(run(step("dropRows", { rows: [0] }), edit)).toContainEqual([
    "Chidi",
    "Cusco",
  ])
  // the row is gone, so there is nothing to change
  expect(run(step("dropRows", { rows: [2] }), edit)).toHaveLength(3)
  expect(pandas(edit)).toContain('set_cells(df, "city", {2: "Cusco"})')
})

test("a paste over several cells is one step", async () => {
  const { grid } = await renderWrangler()
  const cell = grid.getByRole("gridcell", { name: "Oslo", exact: true })
  await cell.click()
  const data = new DataTransfer()
  data.setData("text/plain", "Rome\t5\nBern\t6")
  cell
    .element()
    .dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true })
    )
  await expect
    .element(grid.getByRole("gridcell", { name: "Bern" }))
    .toBeVisible()
  expect(describedSteps()).toEqual(['Change 4 cells in "city", "price"'])
})

test("cells can't be edited when turned off, or while a step or preview is shown", async () => {
  const opens = async (grid: ReturnType<typeof page.getByRole>) => {
    await grid.getByRole("gridcell", { name: "Lima", exact: true }).dblClick()
    return grid.getByRole("textbox").elements().length > 0
  }
  const off = await renderWrangler({ enableCellEditing: false })
  expect(await opens(off.grid)).toBe(false)
  await off.screen.unmount()

  const { grid, start } = await renderWrangler({
    defaultSteps: [step("uppercase", { columns: ["customer"] })],
  })
  await start("Original data")
  expect(await opens(grid)).toBe(false)
  await start("Back to latest")
  await start("Drop duplicate rows")
  expect(await opens(grid)).toBe(false)
  await start("Discard")
  expect(await opens(grid)).toBe(true)
})

test("editing leaves the types of untouched and unchanged cells alone", async () => {
  const data = [
    { code: 1, on: new Date(2024, 0, 2, 9, 30), ok: true },
    { code: "a", on: null, ok: false },
    { code: null, on: null, ok: null },
  ]
  let wrangler!: DataWranglerInstance
  const screen = await render(
    <DataWrangler
      aria-label="Mixed"
      data={data}
      style={{ height: 800, width: 1150 }}
      actions={(instance) => {
        wrangler = instance
        return null
      }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Mixed" })
  const opened = async (name: string) => {
    await grid.getByRole("gridcell", { name, exact: true }).first().dblClick()
    await userEvent.keyboard("{Enter}")
  }
  // saving what is there changes nothing
  await opened("1")
  await opened("2024-01-02T09:30:00")
  await opened("missing")
  expect(wrangler.steps).toEqual([])
  await typeInCell(grid, "a", "b")
  await expect.poll(() => wrangler.steps.length).toBe(1)
  expect(wrangler.table.columns.map((column) => column.values)).toEqual([
    [1, "b", null],
    [new Date(2024, 0, 2, 9, 30), null, null],
    [true, false, null],
  ])
})

test("booleans, dates and cleared cells are edited as their type", async () => {
  let wrangler!: DataWranglerInstance
  const screen = await render(
    <DataWrangler
      aria-label="Typed"
      data={[{ on: new Date(2024, 0, 2), ok: true, size: 5 }]}
      locale="en-US"
      style={{ height: 800, width: 1150 }}
      actions={(instance) => {
        wrangler = instance
        return null
      }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Typed" })
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
  await cell("true").dblClick()
  await page.getByRole("option", { name: "false" }).click()
  await expect.element(cell("false")).toBeVisible()
  await cell("2024-01-02").click()
  await userEvent.keyboard("{Enter}")
  await page.getByRole("textbox").fill("3/4/2024")
  await userEvent.keyboard("{Enter}")
  await expect.element(cell("2024-03-04")).toBeVisible()
  await cell("5").click()
  await userEvent.keyboard("{Delete}")
  await expect.poll(() => wrangler.steps.length).toBe(3)
  expect(wrangler.table.columns.map((column) => column.values[0])).toEqual([
    new Date(2024, 2, 4),
    false,
    null,
  ])
})

test("a fill over several cells is one step", async () => {
  const { grid } = await renderWrangler()
  await grid.getByRole("gridcell", { name: "Oslo", exact: true }).click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}")
  await userEvent.keyboard("{Control>}d{/Control}")
  await expect.poll(() => describedSteps().length).toBe(1)
  expect(describedSteps()).toEqual(['Change 2 cells in "city" to "Oslo"'])
})

test("a mixed column's cell keeps its type when the new text is a value of it", async () => {
  const data = [42, true, new Date(2024, 0, 2), "007", null, 5].map((code) => ({
    code,
  }))
  const values = ["43", "no", "2024-03-04", "008", "9", "five"]
  const edit = step("editCells", {
    cells: values.map((value, row) => ({ row, column: "code", value })),
  })
  expect(applyWranglerSteps(data, [edit]).map((row) => row.code)).toEqual([
    43,
    false,
    new Date(2024, 2, 4),
    "008",
    "9",
    "five",
  ])
  expect(
    wranglerPandasCode(runWranglerSteps(createWranglerTable(data), [edit]))
  ).toContain(
    'set_cells(df, "code", {0: 43, 1: False, 2: pd.Timestamp("2024-03-04"), 3: "008", 4: "9", 5: "five"})'
  )
})

test("typing, filling and pasting in a mixed column keep a cell's type", async () => {
  let wrangler!: DataWranglerInstance
  const screen = await render(
    <DataWrangler
      aria-label="Mixed"
      data={[{ code: 42 }, { code: "007" }, { code: 5 }]}
      style={{ height: 800, width: 1150 }}
      actions={(instance) => {
        wrangler = instance
        return null
      }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Mixed" })
  const codes = () => wrangler.table.columns[0]!.values
  const cell = (name: string) =>
    grid.getByRole("gridcell", { name, exact: true })
  await typeInCell(grid, "42", "43")
  await expect.poll(codes).toEqual([43, "007", 5])
  // text filled from "007" reads as a number where a number was
  await cell("007").click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await userEvent.keyboard("{Control>}d{/Control}")
  await expect.poll(codes).toEqual([43, "007", 7])
  await cell("43").click()
  const clipboardData = new DataTransfer()
  clipboardData.setData("text/plain", "009\n010")
  cell("43")
    .element()
    .dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true })
    )
  await expect.poll(codes).toEqual([9, "010", 7])
})
