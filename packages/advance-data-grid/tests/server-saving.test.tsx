import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
  type DataGridSaveRequest,
  type DataGridSaveResult,
  type EditTransaction,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Product {
  id: string
  name: string
  stock: number
}

const products: Product[] = Array.from({ length: 300 }, (_, index) => ({
  id: `p${index + 1}`,
  name: `Product ${index + 1}`,
  stock: index + 1,
}))

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", editable: true },
  { accessorKey: "stock", header: "Stock", dataType: "number", editable: true },
]

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

async function typeInto(row: number, column: number, text: string) {
  await cell(row, column).click()
  await userEvent.keyboard(`${text}{Enter}`)
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

// records requests; `respond` decides each save's answer
function server(
  respond: (request: DataGridSaveRequest) => Promise<DataGridSaveResult>
) {
  const source = createInMemoryDataSource(products)
  const saves: EditTransaction[][] = []
  let rowRequests = 0
  const dataSource: DataGridDataSource<Product> = {
    getRows: (request) => {
      rowRequests++
      return source.getRows(request)
    },
    save: (request) => {
      saves.push(request.transactions)
      return respond(request)
    },
  }
  return { dataSource, saves, rowRequests: () => rowRequests }
}

const edit = (
  rowId: string,
  columnId: string,
  oldValue: unknown,
  newValue: unknown
): EditTransaction => ({
  source: "edit",
  changes: [{ rowId, columnId, oldValue, newValue }],
})

test("immediate Commit Mode saves each Edit Transaction through the Data Source and updates the cached row", async () => {
  const pending = deferred<DataGridSaveResult>()
  const { dataSource, saves, rowRequests } = server(() => pending.promise)
  const saved: EditTransaction[] = []
  await render(
    <DataGrid
      aria-label="Products"
      columns={columns}
      dataSource={dataSource}
      getRowId={(product) => product.id}
      onEditTransaction={(transaction) => saved.push(transaction)}
      style={{ height: 300, width: 400 }}
    />
  )
  await expect.element(cell(1, 0)).toHaveTextContent("Product 1")
  const requestsBefore = rowRequests()

  await typeInto(1, 0, "Lantern")
  expect(saves).toEqual([[edit("p1", "name", "Product 1", "Lantern")]])
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 0)).toHaveAttribute("data-dirty")
  expect(saved).toEqual([])

  pending.resolve({})
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  expect(saved).toEqual([edit("p1", "name", "Product 1", "Lantern")])
  expect(rowRequests()).toBe(requestsBefore)
})

test("batch Commit Mode sends the collected Edit Transactions on Save", async () => {
  const { dataSource, saves, rowRequests } = server(async () => ({}))
  await render(
    <DataGrid
      aria-label="Products"
      columns={columns}
      dataSource={dataSource}
      getRowId={(product) => product.id}
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )
  await expect.element(cell(1, 0)).toHaveTextContent("Product 1")
  const requestsBefore = rowRequests()

  await typeInto(1, 0, "Lantern")
  await typeInto(2, 1, "40")
  await expect.element(cell(2, 1)).toHaveTextContent("40")
  expect(saves).toEqual([])

  await page.getByRole("button", { name: "Save" }).click()
  expect(saves).toEqual([
    [edit("p1", "name", "Product 1", "Lantern"), edit("p2", "stock", 2, 40)],
  ])
  await expect.element(cell(2, 1)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(2, 1)).toHaveTextContent("40")
  await expect
    .element(page.getByRole("button", { name: "Save" }))
    .toBeDisabled()
  expect(rowRequests()).toBe(requestsBefore)
})

test("per-cell failures mark those cells and keep their Draft values for the next Save", async () => {
  const answers = [
    Promise.resolve<DataGridSaveResult>({
      failures: [{ rowId: "p2", columnId: "stock", error: "Stock too high" }],
    }),
    Promise.resolve<DataGridSaveResult>({}),
  ]
  const { dataSource, saves } = server(() => answers.shift()!)
  await render(
    <DataGrid
      aria-label="Products"
      columns={columns}
      dataSource={dataSource}
      getRowId={(product) => product.id}
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )
  await expect.element(cell(1, 0)).toHaveTextContent("Product 1")
  await typeInto(1, 0, "Lantern")
  await typeInto(2, 1, "900")
  await page.getByRole("button", { name: "Save" }).click()

  await expect.element(cell(2, 1)).toHaveAttribute("data-save-error")
  await expect.element(cell(2, 1)).toHaveTextContent("900")
  await expect.element(cell(2, 1)).toHaveAttribute("data-dirty")
  await expect
    .element(cell(2, 1))
    .toHaveAccessibleDescription("Not saved: Stock too high")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-save-error")
  await expect
    .element(page.getByText("1 unsaved change", { exact: true }))
    .toBeVisible()

  await page.getByRole("button", { name: "Save" }).click()
  expect(saves[1]).toEqual([
    {
      source: "edit",
      changes: [{ rowId: "p2", columnId: "stock", oldValue: 2, newValue: 900 }],
    },
  ])
  await expect.element(cell(2, 1)).not.toHaveAttribute("data-save-error")
  await expect.element(cell(2, 1)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(2, 1)).toHaveTextContent("900")
})

test("a rejected save marks every cell in it and keeps the values", async () => {
  const { dataSource } = server(() => Promise.reject(new Error("Offline")))
  await render(
    <DataGrid
      aria-label="Products"
      columns={columns}
      dataSource={dataSource}
      getRowId={(product) => product.id}
      style={{ height: 300, width: 400 }}
    />
  )
  await expect.element(cell(1, 1)).toHaveTextContent("1")
  await typeInto(1, 1, "7")

  await expect.element(cell(1, 1)).toHaveAttribute("data-save-error")
  await expect.element(cell(1, 1)).toHaveTextContent("7")
  await expect
    .element(cell(1, 1))
    .toHaveAccessibleDescription("Not saved: Offline")
})

test("the in-memory Data Source stores saved values and reports failures from its check", async () => {
  const source = createInMemoryDataSource(products, {
    getRowId: (product) => product.id,
    checkSave: (change) =>
      change.columnId === "stock" && Number(change.newValue) > 500
        ? "Stock too high"
        : undefined,
  })
  const result = await source.save!({
    transactions: [
      edit("p1", "name", "Product 1", "Lantern"),
      edit("p2", "stock", 2, 900),
    ],
  })
  expect(result.failures).toEqual([
    { rowId: "p2", columnId: "stock", error: "Stock too high" },
  ])
  const { rows } = await source.getRows({
    startRow: 0,
    endRow: 2,
    sorting: [],
    columnFilters: [],
    quickSearch: "",
    advancedFilter: null,
    grouping: [],
    groupKeys: [],
    aggregations: {},
    signal: new AbortController().signal,
  })
  expect(rows).toEqual([
    { id: "p1", name: "Lantern", stock: 1 },
    { id: "p2", name: "Product 2", stock: 2 },
  ])
})

const validatedColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", editable: true },
  {
    accessorKey: "stock",
    header: "Stock",
    dataType: "number",
    editable: true,
    validate: (value) => (Number(value) < 0 ? "Must be 0 or more" : null),
  },
]

test("invalid cells stay in the Draft and never reach the Data Source", async () => {
  const { dataSource, saves } = server(async () => ({}))
  await render(
    <DataGrid
      aria-label="Products"
      columns={validatedColumns}
      dataSource={dataSource}
      getRowId={(product) => product.id}
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )
  await expect.element(cell(1, 0)).toHaveTextContent("Product 1")

  await typeInto(1, 1, "-5")
  await typeInto(2, 1, "40")
  await expect.element(cell(1, 1)).toHaveAttribute("aria-invalid", "true")
  await page.getByRole("button", { name: "Save" }).click()
  await expect.poll(() => saves).toEqual([[edit("p2", "stock", 2, 40)]])
  await expect.element(cell(2, 1)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).toHaveAttribute("aria-invalid", "true")

  await typeInto(1, 1, "-6")
  expect(saves).toHaveLength(1)
})

test("editing a grouped Server Row Model saves the leaf row and shows the new value", async () => {
  interface Item {
    id: string
    group: string
    name: string
  }
  const items: Item[] = [
    { id: "i1", group: "Tools", name: "Hammer" },
    { id: "i2", group: "Tools", name: "Saw" },
  ]
  const source = createInMemoryDataSource(items)
  const saves: EditTransaction[][] = []
  const screen = await render(
    <DataGrid
      aria-label="Items"
      columns={[
        { accessorKey: "group", header: "Group" },
        { accessorKey: "name", header: "Name", editable: true },
      ]}
      dataSource={{
        getRows: source.getRows,
        save: async (request) => {
          saves.push(request.transactions)
          return {}
        },
      }}
      initialState={{ grouping: ["group"] }}
      getRowId={(item) => item.id}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Items" })
  await grid
    .getByRole("button", { name: /Expand/ })
    .first()
    .click()
  const saw = grid.getByRole("gridcell", { name: "Saw", exact: true })
  await saw.click()
  await userEvent.keyboard("Jigsaw{Enter}")
  await expect
    .element(grid.getByRole("gridcell", { name: "Jigsaw", exact: true }))
    .toBeVisible()
  expect(saves).toEqual([[edit("i2", "name", "Saw", "Jigsaw")]])
  await expect
    .element(grid.getByRole("gridcell", { name: "Jigsaw", exact: true }))
    .not.toHaveAttribute("data-dirty")
})

interface Person {
  id: string
  name: { first: string }
  city: string
}

const people: Person[] = [
  { id: "a", name: { first: "Ada" }, city: "london" },
  { id: "b", name: { first: "Bo" }, city: "paris" },
]

const personColumns: DataGridColumnDef<Person>[] = [
  { accessorKey: "name.first", header: "First name", editable: true },
  {
    id: "city",
    accessorFn: (person) => person.city.toUpperCase(),
    header: "City",
    editable: true,
  },
]

test("Draft and saved values show in nested accessorKey and accessorFn columns", async () => {
  const source = createInMemoryDataSource(people)
  const dataSource: DataGridDataSource<Person> = {
    getRows: (request) => source.getRows(request),
    save: async () => ({}),
  }
  await render(
    <DataGrid
      aria-label="People"
      columns={personColumns}
      dataSource={dataSource}
      getRowId={(person) => person.id}
      commitMode="batch"
      style={{ height: 300, width: 400 }}
    />
  )
  await expect.element(cell(1, 0)).toHaveTextContent("Ada")

  await typeInto(1, 0, "Grace")
  await typeInto(1, 1, "ROME")
  await expect.element(cell(1, 0)).toHaveTextContent("Grace")
  await expect.element(cell(1, 1)).toHaveTextContent("ROME")

  await page.getByRole("button", { name: "Save" }).click()
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).toHaveTextContent("Grace")
  await expect.element(cell(1, 1)).toHaveTextContent("ROME")

  // a later save of one cell keeps the other's saved value
  await typeInto(1, 0, "Edith")
  await page.getByRole("button", { name: "Save" }).click()
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 0)).toHaveTextContent("Edith")
  await expect.element(cell(1, 1)).toHaveTextContent("ROME")
})
