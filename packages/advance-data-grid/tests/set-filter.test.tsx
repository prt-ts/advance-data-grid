import "./host-theme.css"
import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridLayout,
  type SetFilterModel,
} from "@prt-ts/advance-data-grid"
import {
  builtInDataTypes,
  useDataGrid,
} from "@prt-ts/advance-data-grid/headless"
import {
  functionalUpdate,
  type ColumnFiltersState,
} from "@tanstack/react-table"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  category: string | null
  price: number
}

const products: Product[] = [
  { id: "1", name: "Red Lamp", category: "Lamps", price: 30 },
  { id: "2", name: "Quiet Chair", category: "Chairs", price: 120 },
  { id: "3", name: "Blue Lamp", category: "Lamps", price: 30 },
  { id: "4", name: "Mystery Box", category: null, price: 1200 },
  { id: "5", name: "Oak Desk", category: "Desks", price: 450 },
  { id: "6", name: "Spare Part", category: "", price: 1200 },
]

const productColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "category", header: "Category", filter: "set" },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    filter: "set",
  },
]

function ControlledProducts({
  onChange,
}: {
  onChange?: (filters: ColumnFiltersState) => void
}) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  return (
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
      state={{ columnFilters }}
      onColumnFiltersChange={(updater) => {
        const next = functionalUpdate(updater, columnFilters)
        onChange?.(next)
        setColumnFilters(next)
      }}
    />
  )
}

async function openFilter(column: string) {
  await page
    .getByRole("button", { name: `Filter ${column}`, exact: true })
    .click()
  const dialog = page.getByRole("dialog", { name: `Filter ${column}` })
  await expect.element(dialog).toBeVisible()
  return dialog
}

function visibleNames() {
  const grid = page.getByRole("grid", { name: "Products" }).element()
  return Array.from(
    grid.querySelectorAll('[data-slot="data-grid-cell"][aria-colindex="1"]'),
    (cell) => cell.textContent
  )
}

function entryNames(filter: ReturnType<typeof page.getByRole>) {
  return filter
    .getByRole("checkbox")
    .elements()
    .map((checkbox) => checkbox.getAttribute("aria-label") ?? "")
}

test("the Set Filter lists each distinct value with its count, and unticking one hides its rows", async () => {
  const onChange = vi.fn<(filters: ColumnFiltersState) => void>()
  await render(<ControlledProducts onChange={onChange} />)

  const filter = await openFilter("Category")
  expect(entryNames(filter)).toEqual([
    "(Select all)",
    "Chairs",
    "Desks",
    "Lamps",
    "(Blanks)",
  ])
  for (const checkbox of filter.getByRole("checkbox").all()) {
    await expect.element(checkbox).toBeChecked()
  }
  await expect
    .element(filter.getByRole("checkbox", { name: "Lamps" }))
    .toHaveAccessibleDescription("2")
  await expect
    .element(filter.getByRole("checkbox", { name: "(Blanks)" }))
    .toHaveAccessibleDescription("2")

  await filter.getByRole("checkbox", { name: "Lamps" }).click()
  await expect
    .poll(visibleNames)
    .toEqual(["Quiet Chair", "Mystery Box", "Oak Desk", "Spare Part"])
  expect(onChange).toHaveBeenLastCalledWith([
    {
      id: "category",
      value: { kind: "set", values: ["Chairs", "Desks", null] },
    },
  ])
  await expect
    .element(filter.getByRole("checkbox", { name: "(Select all)" }))
    .toHaveAttribute("aria-checked", "mixed")
  await expect
    .element(page.getByRole("button", { name: "Filter Category (filtered)" }))
    .toBeVisible()
})

test("search narrows the list and select-all applies only to the matching values", async () => {
  const onChange = vi.fn<(filters: ColumnFiltersState) => void>()
  await render(<ControlledProducts onChange={onChange} />)
  const filter = await openFilter("Price")
  expect(entryNames(filter)).toEqual([
    "(Select all)",
    "$30.00",
    "$120.00",
    "$450.00",
    "$1,200.00",
  ])

  await filter.getByRole("searchbox", { name: "Search values" }).fill("0.00")
  await expect
    .poll(() => entryNames(filter))
    .toEqual(["(Select all)", "$30.00", "$120.00", "$450.00", "$1,200.00"])
  await filter.getByRole("searchbox", { name: "Search values" }).fill("$1")
  await expect
    .poll(() => entryNames(filter))
    .toEqual(["(Select all)", "$120.00", "$1,200.00"])

  await filter.getByRole("checkbox", { name: "(Select all)" }).click()
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp", "Oak Desk"])
  expect(onChange).toHaveBeenLastCalledWith([
    { id: "price", value: { kind: "set", values: [30, 450] } },
  ])
  await expect
    .element(filter.getByRole("checkbox", { name: "(Select all)" }))
    .not.toBeChecked()

  await filter.getByRole("checkbox", { name: "$120.00" }).click()
  await expect
    .element(filter.getByRole("checkbox", { name: "(Select all)" }))
    .toHaveAttribute("aria-checked", "mixed")
  await filter.getByRole("checkbox", { name: "(Select all)" }).click()
  await expect.poll(visibleNames).toHaveLength(6)
  expect(onChange).toHaveBeenLastCalledWith([])

  await filter.getByRole("searchbox", { name: "Search values" }).fill("nothing")
  await expect.element(filter.getByText("No matching values")).toBeVisible()
})

test("empty values share one (Blanks) entry that filters like any other value", async () => {
  await render(<ControlledProducts />)
  const filter = await openFilter("Category")
  await filter.getByRole("checkbox", { name: "(Blanks)" }).click()
  await expect
    .poll(visibleNames)
    .toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp", "Oak Desk"])

  await filter.getByRole("searchbox", { name: "Search values" }).fill("blank")
  await expect
    .poll(() => entryNames(filter))
    .toEqual(["(Select all)", "(Blanks)"])
  await filter.getByRole("checkbox", { name: "(Blanks)" }).click()
  await expect.poll(visibleNames).toHaveLength(6)
})

test("a saved layout brings back a Set Filter", async () => {
  const layouts: DataGridLayout[] = []
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
      onLayoutChange={(layout) => layouts.push(layout)}
    />
  )
  const filter = await openFilter("Category")
  await filter.getByRole("checkbox", { name: "Lamps" }).click()
  await filter.getByRole("checkbox", { name: "(Blanks)" }).click()
  await expect.poll(visibleNames).toEqual(["Quiet Chair", "Oak Desk"])
  await expect
    .poll(() => layouts.at(-1)?.columnFilters)
    .toEqual([
      { id: "category", value: { kind: "set", values: ["Chairs", "Desks"] } },
    ])
  const saved = JSON.parse(JSON.stringify(layouts.at(-1))) as DataGridLayout
  await screen.unmount()

  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
      initialLayout={saved}
    />
  )
  await expect.poll(visibleNames).toEqual(["Quiet Chair", "Oak Desk"])
  await page.getByRole("button", { name: "Filter Category (filtered)" }).click()
  const restored = page.getByRole("dialog", { name: "Filter Category" })
  await expect
    .element(restored.getByRole("checkbox", { name: "Lamps" }))
    .not.toBeChecked()
  await expect
    .element(restored.getByRole("checkbox", { name: "Chairs" }))
    .toBeChecked()
})

interface Sku {
  id: number
  code: string
}

const skus: Sku[] = Array.from({ length: 5000 }, (_, index) => ({
  id: index,
  code: `SKU-${String(index).padStart(4, "0")}`,
}))

test("a long value list draws only the entries in view", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={skus}
      columns={[{ accessorKey: "code", header: "Code", filter: "set" }]}
      getRowId={(sku) => String(sku.id)}
      style={{ height: 400, width: 400 }}
    />
  )
  const filter = await openFilter("Code")
  const values = filter.getByRole("group", { name: "Values" })
  await expect
    .element(values.getByRole("checkbox", { name: "SKU-0000" }))
    .toBeVisible()
  expect(values.getByRole("checkbox").elements().length).toBeLessThan(20)
  expect(values.getByRole("checkbox", { name: "SKU-4999" }).query()).toBeNull()

  values.element().scrollTop = values.element().scrollHeight
  await expect
    .element(values.getByRole("checkbox", { name: "SKU-4999" }))
    .toBeVisible()
  expect(values.getByRole("checkbox").elements().length).toBeLessThan(20)

  await values.getByRole("checkbox", { name: "SKU-4999" }).click()
  await expect
    .element(page.getByRole("grid", { name: "Products" }))
    .toHaveAttribute("aria-rowcount", "5000")
})

interface Order {
  id: string
  status: string
  shippedOn: Date | null
}

const orders: Order[] = [
  { id: "a", status: "Open", shippedOn: null },
  { id: "b", status: "Shipped", shippedOn: new Date(Date.UTC(2024, 4, 2)) },
  { id: "c", status: "Shipped", shippedOn: new Date(Date.UTC(2024, 0, 15)) },
  { id: "d", status: "Returned", shippedOn: new Date(Date.UTC(2024, 0, 15)) },
]

test("the headless hook lists entries after the other filters and filters by a model that survives JSON", async () => {
  const model: SetFilterModel = {
    kind: "set",
    values: ["2024-01-15T00:00:00.000Z", null],
  }
  const { result } = await renderHook(() =>
    useDataGrid({
      data: orders,
      columns: [
        { accessorKey: "status", header: "Status", dataType: "select" },
        {
          accessorKey: "shippedOn",
          header: "Shipped on",
          dataType: "date",
          filter: "set",
          formatOptions: { timeZone: "UTC" },
        },
      ],
      locale: "en-US",
      getRowId: (order) => order.id,
      state: {
        columnFilters: JSON.parse(
          JSON.stringify([{ id: "shippedOn", value: model }])
        ) as ColumnFiltersState,
      },
    })
  )
  const grid = result.current

  expect(grid.getRowModel().rows.map((row) => row.id)).toEqual(["a", "c", "d"])
  expect(grid.getColumn("status")?.getFilterKind()).toBe("set")
  expect(grid.getColumn("status")?.getSetFilterEntries()).toEqual([
    { value: "Open", label: "Open", count: 1 },
    { value: "Returned", label: "Returned", count: 1 },
    { value: "Shipped", label: "Shipped", count: 1 },
  ])
  expect(grid.getColumn("shippedOn")?.getSetFilterEntries()).toEqual([
    { value: "2024-01-15T00:00:00.000Z", label: "Jan 15, 2024", count: 2 },
    { value: "2024-05-02T00:00:00.000Z", label: "May 2, 2024", count: 1 },
    { value: null, label: "", count: 1 },
  ])
})

interface Person {
  id: string
  skills: string[] | null
}

const people: Person[] = [
  { id: "a", skills: ["React", "SQL"] },
  { id: "b", skills: ["SQL", "SQL"] },
  { id: "c", skills: ["", ""] },
  { id: "d", skills: null },
]

const join = (value: unknown) => (value as string[]).join()

test.each<[string, Partial<DataGridColumnDef<Person>>]>([
  ["the built-in format", {}],
  ["the column's own format", { format: join }],
  ["a custom data type's format", { dataType: "tags" }],
])("a column of lists gives one entry per item, with %s", async (_, column) => {
  const { result } = await renderHook(() =>
    useDataGrid<Person>({
      data: people,
      columns: [
        { accessorKey: "skills", header: "Skills", filter: "set", ...column },
      ],
      dataTypes: { tags: { ...builtInDataTypes.text, format: join } },
      getRowId: (person) => person.id,
      initialState: {
        columnFilters: [
          { id: "skills", value: { kind: "set", values: ["React", null] } },
        ],
      },
    })
  )
  const grid = result.current

  expect(grid.getColumn("skills")?.getSetFilterEntries()).toEqual([
    { value: "React", label: "React", count: 1 },
    { value: "SQL", label: "SQL", count: 2 },
    { value: null, label: "", count: 2 },
  ])
  expect(grid.getRowModel().rows.map((row) => row.id)).toEqual(["a", "c", "d"])
})
