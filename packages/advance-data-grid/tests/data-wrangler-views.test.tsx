import { MonacoJsonView } from "@prt-ts/advance-data-grid/monaco"
import {
  applyWranglerSteps,
  DataWrangler,
  type DataWranglerInstance,
  type DataWranglerProps,
  type WranglerSheet,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"
import { beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

vi.mock("@monaco-editor/react", () => ({
  default: ({
    value,
    language,
    theme,
    options,
  }: {
    value: string
    language: string
    theme: string
    options: { readOnly: boolean; ariaLabel: string }
  }) => (
    <textarea
      aria-label={options.ariaLabel}
      readOnly={options.readOnly}
      data-language={language}
      data-theme={theme}
      value={value}
    />
  ),
}))

const cities = [
  { city: "Oslo", country: "NO", visits: 4 },
  { city: "Bergen", country: "NO", visits: 9 },
  { city: "Lisbon", country: "PT", visits: 7 },
]

beforeEach(() => page.viewport(1200, 900))

async function renderCities(props: Partial<DataWranglerProps> = {}) {
  let wrangler!: DataWranglerInstance
  const element = (more: Partial<DataWranglerProps> = {}) => (
    <DataWrangler
      aria-label="Cities"
      data={cities}
      locale="en-US"
      style={{ height: 800, width: 1150 }}
      actions={(instance) => {
        wrangler = instance
        return null
      }}
      {...props}
      {...more}
    />
  )
  const screen = await render(element())
  const grid = screen.getByLabelText("Cities", { exact: true })
  return {
    screen,
    grid,
    getWrangler: () => wrangler,
    rerender: (more: Partial<DataWranglerProps>) =>
      screen.rerender(element(more)),
    button: (name: string) => screen.getByRole("button", { name }),
    cell: (name: string) => grid.getByRole("gridcell", { name, exact: true }),
    header: (name: string) => grid.getByRole("columnheader", { name }),
  }
}

const columnNames = (wrangler: DataWranglerInstance) =>
  wrangler.table.columns.map(({ name }) => name)

test("read-only keeps what is for looking and nothing that changes data", async () => {
  const steps: WranglerStep[] = [
    { id: "a", operation: "dropColumns", params: { columns: ["visits"] } },
  ]
  const { screen, button, cell, header, getWrangler } = await renderCities({
    readOnly: true,
    defaultSteps: steps,
    defaultCodeOpen: true,
  })
  // its steps still count
  expect(columnNames(getWrangler())).toEqual(["city", "country"])
  await expect
    .element(screen.getByRole("region", { name: "Data summary" }))
    .toBeVisible()
  for (const name of ["Undo", "Redo", "Remove all", "Copy code"]) {
    await expect.element(button(name)).not.toBeInTheDocument()
  }
  await cell("Oslo").dblClick()
  await userEvent.keyboard("x{Delete}{Control>}z{/Control}")
  await header("city").click()
  await userEvent.keyboard("{Delete}")
  expect(getWrangler().steps).toEqual(steps)
  await cell("Oslo").click({ button: "right" })
  await expect
    .element(screen.getByRole("menuitem", { name: "Copy", exact: true }))
    .toBeVisible()
  for (const name of ["Cut", "Paste", "Remove rows"]) {
    await expect
      .element(screen.getByRole("menuitem", { name }))
      .not.toBeInTheDocument()
  }
})

test("loading and no data say so", async () => {
  const { screen, grid, rerender } = await renderCities({
    data: [],
    loading: true,
  })
  await expect
    .element(screen.getByRole("status"))
    .toHaveTextContent("Loading data…")
  await expect
    .element(screen.getByText("There is no data to show"))
    .not.toBeInTheDocument()
  await rerender({ data: [], loading: false })
  await expect
    .element(screen.getByText("There is no data to show"))
    .toBeVisible()
  await rerender({ data: [], loading: false, emptyState: "Pick a file" })
  await expect.element(screen.getByText("Pick a file")).toBeVisible()
  await rerender({ data: cities, loading: false })
  await expect
    .element(grid.getByRole("gridcell", { name: "Oslo", exact: true }))
    .toBeVisible()
})

test("frozen columns stay in view", async () => {
  const { cell } = await renderCities({
    frozenColumns: 1,
    style: { height: 800, width: 760 },
  })
  await expect.element(cell("Oslo")).toBeVisible()
  expect(getComputedStyle(cell("Oslo").element()).position).toBe("sticky")
  expect(getComputedStyle(cell("4").element()).position).not.toBe("sticky")
})

test("cells take a style from their value", async () => {
  const cellStyle = (value: unknown, column: string) =>
    column === "visits" && Number(value) > 6
      ? { backgroundColor: "rgb(1, 2, 3)" }
      : undefined
  const { cell } = await renderCities({ cellStyle })
  await expect
    .element(cell("9"))
    .toHaveStyle({ backgroundColor: "rgb(1, 2, 3)" })
  await expect
    .element(cell("4"))
    .not.toHaveStyle({ backgroundColor: "rgb(1, 2, 3)" })
})

test("a group's heading has the color of its value", async () => {
  const { grid } = await renderCities({
    groupBy: "country",
    cellStyle: (value) =>
      value === "NO" ? { backgroundColor: "rgb(1, 2, 3)" } : undefined,
  })
  await expect.element(grid.getByText("(2)")).toBeVisible()
  const colored = [
    ...grid.element().querySelectorAll<HTMLElement>('[role="gridcell"]'),
  ].filter(({ style }) => style.backgroundColor === "rgb(1, 2, 3)")
  expect(colored.map((cell) => cell.textContent)).toEqual(["NO (2)"])
})

test("group rows only change how the data looks", async () => {
  const { screen, grid, cell, getWrangler } = await renderCities({
    groupBy: "country",
  })
  await expect.element(grid.getByText("(2)")).toBeVisible()
  await expect.element(cell("Bergen")).toBeVisible()
  // everything, group rows too
  await cell("Oslo").click()
  await userEvent.keyboard("{Control>}a{/Control}")
  await screen
    .getByRole("region", { name: "Selection" })
    .getByRole("button", { name: "Extract to new sheet" })
    .click()
  await expect.poll(() => getWrangler().table.rowIds.length).toBe(cities.length)
})

test("the right-click menu works on the cell's row and column", async () => {
  const { screen, cell, getWrangler } = await renderCities()
  await cell("Bergen").click({ button: "right" })
  await screen.getByRole("menuitem", { name: "Remove rows" }).click()
  await expect.element(cell("Bergen")).not.toBeInTheDocument()
  await expect
    .element(screen.getByRole("menuitem", { name: "Remove rows" }))
    .not.toBeInTheDocument()
  await cell("7").click({ button: "right" })
  await screen.getByRole("menuitem", { name: "Remove columns" }).click()
  await expect
    .poll(() => columnNames(getWrangler()))
    .toEqual(["city", "country"])
})

test("Delete removes whole columns and checked rows, and clears cells", async () => {
  const { grid, header, cell, getWrangler } = await renderCities()
  await header("country").click()
  await userEvent.keyboard("{Delete}")
  await expect
    .poll(() => columnNames(getWrangler()))
    .toEqual(["city", "visits"])
  const check = grid
    .getByRole("checkbox", { name: "Select row" })
    .nth(1)
    .element() as HTMLElement
  check.click()
  check.closest<HTMLElement>('[role="gridcell"]')!.focus()
  await userEvent.keyboard("{Delete}")
  await expect.element(cell("Bergen")).not.toBeInTheDocument()
  await cell("Lisbon").click()
  await userEvent.keyboard("{Delete}")
  await expect
    .poll(() => getWrangler().steps.map(({ operation }) => operation))
    .toEqual(["dropColumns", "dropRows", "editCells"])
})

test("every step can be removed at once, and undone", async () => {
  const { button, getWrangler } = await renderCities()
  getWrangler().applyOperation("dropColumns", { columns: ["city"] })
  await expect.poll(() => getWrangler().steps.length).toBe(1)
  getWrangler().applyOperation("dropColumns", { columns: ["visits"] })
  await button("Remove all").click()
  await expect
    .poll(() => columnNames(getWrangler()))
    .toEqual(["city", "country", "visits"])
  await button("Undo").click()
  await expect.poll(() => columnNames(getWrangler())).toEqual(["country"])
})

test("sheets say how many rows they have and whether they changed", async () => {
  const sheets: WranglerSheet[] = [
    { name: "Cities", data: cities },
    {
      name: "Norway",
      data: cities,
      steps: [
        {
          id: "a",
          operation: "filter",
          params: { column: "country", condition: "equals", value: "NO" },
        },
      ],
    },
  ]
  const { screen, getWrangler } = await renderCities({
    data: undefined,
    sheets,
  })
  const tab = (name: string) => screen.getByRole("tab", { name, exact: true })
  await expect.element(tab("Norway")).toHaveAccessibleDescription("2 rows")
  const states = () => getWrangler().sheets.map(({ changed }) => changed)
  expect(states()).toEqual([false, false])
  getWrangler().applyOperation("dropRows", { rows: [0] })
  await expect
    .element(tab("Cities"))
    .toHaveAccessibleDescription("2 rows, unsaved changes")
  getWrangler().undo()
  await expect.poll(states).toEqual([false, false])
  getWrangler().redo()
  await expect.poll(states).toEqual([true, false])
  getWrangler().markSaved()
  await expect.poll(states).toEqual([false, false])
  getWrangler().undo()
  await expect.poll(states).toEqual([true, false])
})

test("a step made while the app is saving stays unsaved", async () => {
  const { getWrangler } = await renderCities()
  const isChanged = () => getWrangler().sheets[0]!.changed
  getWrangler().applyOperation("dropRows", { rows: [0] })
  await expect.poll(isChanged).toBe(true)
  // the instance a save button was clicked with
  const saving = getWrangler()
  getWrangler().applyOperation("dropRows", { rows: [1] })
  await expect.poll(() => getWrangler().steps.length).toBe(2)
  saving.markSaved()
  await expect.poll(isChanged).toBe(true)
  getWrangler().undo()
  await expect.poll(isChanged).toBe(false)
})

test("the app's sheet actions open from a button and a right-click on a tab", async () => {
  const extract = vi.fn()
  const { screen, button } = await renderCities({
    data: undefined,
    sheets: [
      { name: "One", data: cities },
      { name: "Two", data: cities },
    ],
    sheetMenuItems: (sheet) => [
      {
        id: "extract",
        label: "Extract to file",
        onSelect: () => extract(sheet.id),
      },
    ],
  })
  const item = screen.getByRole("menuitem", { name: "Extract to file" })
  await button("Sheet actions: One").click()
  await item.click()
  expect(extract).toHaveBeenLastCalledWith("One")
  await expect.element(item).not.toBeInTheDocument()
  await screen.getByRole("tab", { name: "Two" }).click({ button: "right" })
  await item.click()
  expect(extract).toHaveBeenLastCalledWith("Two")
})

test("columns are combined into one, without the missing values", () => {
  expect(
    applyWranglerSteps(
      [
        { first: "Ana", last: "Costa", age: 3 },
        { first: "Bo", last: null, age: 4 },
      ],
      [
        {
          id: "a",
          operation: "combineColumns",
          params: {
            columns: ["first", "last", "age"],
            separator: " ",
            newName: "all",
          },
        },
      ]
    ).map(({ all }) => all)
  ).toEqual(["Ana Costa 3", "Bo 4"])
})

test("Raw JSON can be drawn by the Monaco editor, in the colors around it", async () => {
  const { screen, rerender } = await renderCities({
    jsonView: MonacoJsonView,
  })
  await screen.getByRole("tab", { name: "Raw JSON" }).click()
  const editor = screen.getByRole("textbox", { name: "Raw JSON" })
  await expect.element(editor).toHaveAttribute("readonly")
  await expect.element(editor).toHaveAttribute("data-language", "json")
  expect(JSON.parse((editor.element() as HTMLTextAreaElement).value)).toEqual(
    cities
  )
  await expect.element(editor).toHaveAttribute("data-theme", "light")
  await rerender({ jsonView: undefined })
  await expect.element(editor).not.toBeInTheDocument()
  await expect
    .element(screen.getByRole("region", { name: "Raw JSON" }))
    .toMatchTextContent('"city": "Oslo"')
})

test("an edit that isn't JSON still counts as a change", async () => {
  const { getWrangler } = await renderCities({ data: [{ n: 1 }, { n: "x" }] })
  const isChanged = () => getWrangler().sheets[0]!.changed
  const edit = (value: unknown) =>
    getWrangler().applyOperation("editCells", {
      cells: [{ row: 0, column: "n", value }],
    })
  edit(Infinity)
  await expect.poll(isChanged).toBe(true)
  getWrangler().markSaved()
  await expect.poll(isChanged).toBe(false)
  getWrangler().undo()
  await expect.poll(() => getWrangler().steps.length).toBe(0)
  edit(null)
  await expect.poll(() => getWrangler().steps.length).toBe(1)
  expect(isChanged()).toBe(true)
})

test("a sheet says when a step fails, as its data isn't complete", async () => {
  const drop = { id: "a", operation: "dropColumns" }
  const { getWrangler } = await renderCities({
    data: undefined,
    sheets: [
      { name: "One", data: cities },
      {
        name: "Two",
        data: cities,
        steps: [{ ...drop, params: { columns: ["gone"] } }],
      },
    ],
  })
  expect(getWrangler().sheets.map(({ failed }) => failed)).toEqual([
    false,
    true,
  ])
})

test("a removal that runs late keeps the sheets the app has by then", async () => {
  const sheet = (name: string): WranglerSheet => ({ name, data: cities })
  const onSheetsChange = vi.fn<(sheets: readonly WranglerSheet[]) => void>()
  const { screen, getWrangler, rerender } = await renderCities({
    data: undefined,
    sheets: ["A", "B", "C"].map(sheet),
    onSheetsChange,
  })
  const saving = getWrangler()
  await rerender({ sheets: ["A", "C"].map(sheet) })
  saving.removeSheet("A")
  expect(onSheetsChange.mock.lastCall![0].map(({ name }) => name)).toEqual([
    "C",
  ])
  await expect
    .element(screen.getByRole("tab", { name: "A", exact: true }))
    .not.toBeInTheDocument()
})

test("an operation being set up waits while the data is read-only", async () => {
  const { screen, button, getWrangler, rerender } = await renderCities()
  const summary = screen.getByRole("heading", { name: "Data summary" })
  getWrangler().startOperation("dropColumns", { columns: ["visits"] })
  await expect.element(button("Apply")).toBeVisible()
  await expect.poll(() => getWrangler().viewing).toBe("preview")
  await rerender({ readOnly: true })
  await expect.element(button("Apply")).not.toBeInTheDocument()
  await expect.element(summary).toBeVisible()
  expect(getWrangler().viewing).toBe("latest")
  await rerender({ readOnly: false })
  await button("Apply").click()
  await expect
    .poll(() => columnNames(getWrangler()))
    .toEqual(["city", "country"])
})

test("an open cell editor closes without a change when the data becomes read-only", async () => {
  const { grid, cell, getWrangler, rerender } = await renderCities()
  await cell("Oslo").dblClick()
  const editor = grid.getByRole("gridcell").getByRole("textbox")
  await editor.fill("Paris")
  await rerender({ readOnly: true })
  await expect.element(editor).not.toBeInTheDocument()
  await userEvent.keyboard("{Enter}")
  expect(getWrangler().steps).toEqual([])
  await rerender({ readOnly: false })
  await expect.element(cell("Oslo")).toBeVisible()
  await expect.element(editor).not.toBeInTheDocument()
})

test("rows without any field are still shown as JSON", async () => {
  const { screen } = await renderCities({ data: [{}, {}] })
  const empty = screen.getByText("There is no data to show")
  await expect.element(empty).toBeVisible()
  await screen.getByRole("tab", { name: "Raw JSON" }).click()
  await expect.element(empty).not.toBeInTheDocument()
  await expect
    .element(screen.getByRole("region", { name: "Raw JSON" }))
    .toMatchTextContent("{}")
})
