import {
  applyWranglerSteps,
  builtInWranglerOperations,
  createWranglerTable,
  DataWrangler,
  profileWranglerColumn,
  suggestWranglerSteps,
  wranglerCsv,
  wranglerJson,
  wranglerRecords,
  type WranglerParams,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { parseExcel, wranglerExcel } from "@prt-ts/advance-data-grid/excel"
import { expect, test } from "vitest"
import { page } from "vitest/browser"
import { render } from "vitest-browser-react"

const day = new Date(2024, 2, 5)

const mixed = [
  { id: 1, code: 1, note: "a" },
  { id: 2, code: "1", note: true },
  { id: 3, code: "B-2", note: day },
  { id: 4, code: 10, note: null },
  { id: 5, code: null, note: 2.5 },
]

const step = (operation: string, params: WranglerParams): WranglerStep => ({
  id: `${operation}-${JSON.stringify(params)}`,
  operation,
  params,
})

const apply = (operation: string, params: WranglerParams) =>
  applyWranglerSteps(mixed, [step(operation, params)])

test("rows with mixed columns come back as they were loaded", () => {
  expect(applyWranglerSteps(mixed, [])).toStrictEqual(mixed)
  expect(wranglerRecords(createWranglerTable(mixed))).toStrictEqual(mixed)
  // the header still says one type
  expect(createWranglerTable(mixed).columns.map(({ type }) => type)).toEqual([
    "number",
    "text",
    "text",
  ])
})

test("a column declared as text keeps its values too", () => {
  const columns = [{ name: "code", type: "text" as const }]
  expect(applyWranglerSteps(mixed, [], { columns })).toStrictEqual(
    mixed.map(({ code }) => ({ code }))
  )
})

const codes = (rows: Record<string, unknown>[]) => rows.map((row) => row.code)

test("a step leaves the columns it doesn't name alone", () => {
  const cleaned = apply("fillMissing", {
    column: "code",
    method: "value",
    value: "none",
  })
  expect(codes(cleaned)).toStrictEqual([1, "1", "B-2", 10, "none"])
  expect(cleaned.map(({ id, note }) => ({ id, note }))).toStrictEqual(
    mixed.map(({ id, note }) => ({ id, note }))
  )
})

test("sorting puts numbers, then dates, then text", () => {
  const sorted = (column: string, direction: string) =>
    apply("sort", { column, direction }).map((row) => row[column])
  expect(sorted("code", "ascending")).toStrictEqual([1, 10, "1", "B-2", null])
  expect(sorted("code", "descending")).toStrictEqual(["B-2", "1", 10, 1, null])
  expect(sorted("note", "ascending")).toStrictEqual([true, 2.5, day, "a", null])
})

test.each([
  ["equals", "1", [1, 2]],
  ["notEquals", "1", [3, 4, 5]],
  ["contains", "1", [1, 2, 4]],
  ["startsWith", "b", [3]],
])("filtering %s compares the text of each value", (condition, value, ids) => {
  expect(
    apply("filter", { column: "code", condition, value }).map((row) => row.id)
  ).toEqual(ids)
})

test("find and replace changes only the values that match", () => {
  const replaced = (wholeCell: boolean) =>
    codes(
      apply("findReplace", {
        column: "code",
        find: "1",
        replacement: "x",
        wholeCell,
      })
    )
  expect(replaced(true)).toStrictEqual(["x", "x", "B-2", 10, null])
  expect(replaced(false)).toStrictEqual(["x", "x", "B-2", "x0", null])
})

test("text formats leave values that aren't text", () => {
  expect(
    apply("uppercase", { columns: ["note"] }).map((row) => row.note)
  ).toStrictEqual(["A", true, day, null, 2.5])
})

test("text length and splitting read each value as text", () => {
  expect(
    apply("textLength", { column: "code", newName: "length" }).map(
      (row) => row.length
    )
  ).toEqual([1, 1, 3, 2, null])
  expect(
    apply("splitText", { column: "note", delimiter: ".", parts: 2 }).map(
      (row) => [row.note_1, row.note_2]
    )
  ).toEqual([
    ["a", null],
    ["true", null],
    ["2024-03-05", null],
    [null, null],
    ["2", "5"],
  ])
})

test("one-hot encoding makes one column for values that read the same", () => {
  const [first, second, third] = apply("oneHotEncode", { column: "code" })
  expect(Object.keys(first!)).toEqual([
    "id",
    "note",
    "code_1",
    "code_10",
    "code_B-2",
  ])
  expect([first!.code_1, second!.code_1, third!.code_1]).toEqual([
    true,
    true,
    false,
  ])
})

test("grouping keeps a number and its text apart, numbers first", () => {
  expect(codes(apply("groupBy", { columns: ["code"] }))).toStrictEqual([
    1,
    10,
    "1",
    "B-2",
    null,
  ])
})

test("statistics and suggestions read mixed columns", () => {
  const table = createWranglerTable(mixed)
  const profile = profileWranglerColumn(table.columns[1]!)
  expect(profile).toMatchObject({
    missing: 1,
    distinct: 4,
    text: { shortest: 1, longest: 3 },
  })
  const scores = createWranglerTable(
    [1, 2, 3, 4, "5"].map((score) => ({ score }))
  )
  expect(suggestWranglerSteps(scores).map(({ kind }) => kind)).toEqual([
    "numbersAsText",
  ])
})

test.each([
  ["number", [1, 1, null, 10, null]],
  ["text", ["1", "1", "B-2", "10", null]],
  ["boolean", [true, true, null, true, null]],
  ["date", [null, null, null, null, null]],
])("changing a mixed column to %s converts all of it", (type, values) => {
  expect(codes(apply("changeType", { column: "code", type }))).toStrictEqual(
    values
  )
})

test("only a text column with other values can become text", () => {
  const changeType = builtInWranglerOperations.find(
    (operation) => operation.id === "changeType"
  )!
  const param = changeType.params[1]!
  const offered = (column: string) => {
    const table = createWranglerTable([{ mixed: 1, text: "a" }, { mixed: "a" }])
    if (param.kind !== "select" || typeof param.options !== "function") return
    return param.options({ column }, table).map((option) => option.value)
  }
  expect(offered("mixed")).toContain("text")
  expect(offered("text")).not.toContain("text")
})

test("CSV and JSON keep numbers as numbers", () => {
  const table = createWranglerTable(
    [-5, "-x", 2.5, "7"].map((value) => ({ value }))
  )
  // only text is guarded against spreadsheet formulas
  expect(wranglerCsv(table)).toBe("value\r\n-5\r\n'-x\r\n2.5\r\n7")
  expect(JSON.parse(wranglerJson(table))).toStrictEqual(
    [-5, "-x", 2.5, "7"].map((value) => ({ value }))
  )
})

test("Excel keeps numbers and dates of a mixed column", async () => {
  const data = [{ v: 1 }, { v: "1" }, { v: day }, { v: true }]
  const bytes = await wranglerExcel([
    { name: "Mixed", table: createWranglerTable(data) },
  ])
  expect((await parseExcel(bytes.buffer))[0]!.data).toStrictEqual(data)
})

test("the grid shows, searches and analyses a mixed column", async () => {
  await page.viewport(1200, 900)
  const screen = await render(
    <DataWrangler
      aria-label="Codes"
      data={[{ code: 1 }, { code: "1" }, { code: "B-2" }, { code: 10 }]}
      locale="en-US"
      style={{ height: 800, width: 1150 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Codes" })
  await expect
    .element(grid.getByRole("gridcell", { name: "10", exact: true }))
    .toBeVisible()
  await grid.getByRole("columnheader", { name: "code" }).click()
  const analysis = screen.getByRole("region", { name: "Analysis of code" })
  // one entry for the number and the text that read the same
  await expect
    .element(analysis.getByRole("button", { name: /^1\s*2 \(50%\)/ }))
    .toBeVisible()
  await screen
    .getByRole("searchbox", { name: "Search", exact: true })
    .fill("10")
  await expect.element(screen.getByText("1 of 4 rows shown")).toBeVisible()
})

test("values that only look alike are kept apart", () => {
  const values = [new Date(0), 0, [1], "\0[1]", "\0\0[1]", "\0@0"]
  const rows = values.map((v) => ({ v, w: 1 }))
  const run = (operation: string, params: WranglerParams) =>
    applyWranglerSteps(rows, [{ id: "a", operation, params }])
  for (const columns of [["v"], ["v", "w"]]) {
    expect(run("dropDuplicates", { columns, keep: "first" })).toStrictEqual(
      rows
    )
    expect(run("groupBy", { columns })).toHaveLength(rows.length)
  }
})
