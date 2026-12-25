import {
  DataGrid,
  type ConditionFilterModel,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  builtInFilterTypes,
  useDataGrid,
  type FilterTypeDefinition,
} from "@prt-ts/advance-data-grid/headless"
import {
  functionalUpdate,
  type ColumnFiltersState,
} from "@tanstack/react-table"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  stock: number | null
  addedOn: Date
}

const products: Product[] = [
  { id: "1", name: "Red Lamp", stock: 3, addedOn: new Date(2024, 0, 10) },
  { id: "2", name: "Quiet Chair", stock: 12, addedOn: new Date(2024, 2, 5) },
  { id: "3", name: "Blue Lamp", stock: 25, addedOn: new Date(2024, 5, 20) },
  { id: "4", name: "", stock: null, addedOn: new Date(2024, 8, 1) },
  { id: "5", name: "Oak Desk", stock: 40, addedOn: new Date(2024, 11, 24) },
]

const productColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", dataType: "text" },
  { accessorKey: "stock", header: "Stock", dataType: "number" },
  { accessorKey: "addedOn", header: "Added on", dataType: "date" },
]

async function renderProducts() {
  return render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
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

test("a text Condition Filter keeps the rows that contain the text and marks the header", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })

  const filter = await openFilter("Name")
  await expect
    .element(filter.getByRole("combobox", { name: "Condition" }))
    .toHaveValue("contains")
  await filter.getByRole("textbox", { name: "Value" }).fill("lamp")

  await expect.element(grid).toHaveAttribute("aria-rowcount", "3")
  await expect
    .element(grid.getByRole("gridcell", { name: "Red Lamp" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("gridcell", { name: "Blue Lamp" }))
    .toBeVisible()
  expect(grid.getByRole("gridcell", { name: "Quiet Chair" }).query()).toBeNull()
  await expect
    .element(
      grid.getByRole("button", { name: "Filter Name (filtered)", exact: true })
    )
    .toBeVisible()
})

function visibleNames() {
  const grid = page.getByRole("grid", { name: "Products" }).element()
  return Array.from(
    grid.querySelectorAll('[data-slot="data-grid-cell"][aria-colindex="1"]'),
    (cell) => cell.textContent
  )
}

async function applyCondition(
  column: string,
  condition: string,
  values: string[] = []
) {
  const filter = await openFilter(column)
  await filter
    .getByRole("combobox", { name: "Condition", exact: true })
    .selectOptions(condition)
  const labels = values.length === 2 ? ["From", "To"] : ["Value"]
  for (const [index, value] of values.entries()) {
    await filter.getByLabelText(labels[index]!, { exact: true }).fill(value)
  }
}

test.each([
  ["Contains", ["lamp"], ["Red Lamp", "Blue Lamp"]],
  ["Doesn't contain", ["lamp"], ["Quiet Chair", "", "Oak Desk"]],
  ["Equals", ["oak desk"], ["Oak Desk"]],
  ["Doesn't equal", ["Oak Desk"], ["Red Lamp", "Quiet Chair", "Blue Lamp", ""]],
  ["Starts with", ["blue"], ["Blue Lamp"]],
  ["Ends with", ["chair"], ["Quiet Chair"]],
  ["Empty", [], [""]],
  ["Not empty", [], ["Red Lamp", "Quiet Chair", "Blue Lamp", "Oak Desk"]],
])("the text condition %s %j keeps %j", async (condition, values, kept) => {
  await renderProducts()
  await applyCondition("Name", condition, values)
  await expect.poll(visibleNames).toEqual(kept)
})

test.each([
  ["Equals", ["12"], ["Quiet Chair"]],
  ["Doesn't equal", ["12"], ["Red Lamp", "Blue Lamp", "", "Oak Desk"]],
  ["Less than", ["12"], ["Red Lamp"]],
  ["Less than or equal", ["12"], ["Red Lamp", "Quiet Chair"]],
  ["Greater than", ["12"], ["Blue Lamp", "Oak Desk"]],
  ["Greater than or equal", ["25"], ["Blue Lamp", "Oak Desk"]],
  ["Between", ["10", "30"], ["Quiet Chair", "Blue Lamp"]],
  ["Empty", [], [""]],
  ["Not empty", [], ["Red Lamp", "Quiet Chair", "Blue Lamp", "Oak Desk"]],
])("the number condition %s %j keeps %j", async (condition, values, kept) => {
  await renderProducts()
  await applyCondition("Stock", condition, values)
  await expect.poll(visibleNames).toEqual(kept)
})

test.each([
  ["Equals", ["2024-03-05"], ["Quiet Chair"]],
  ["Less than", ["2024-03-05"], ["Red Lamp"]],
  ["Greater than or equal", ["2024-06-20"], ["Blue Lamp", "", "Oak Desk"]],
  ["Between", ["2024-03-01", "2024-09-01"], ["Quiet Chair", "Blue Lamp", ""]],
])("the date condition %s %j keeps %j", async (condition, values, kept) => {
  await renderProducts()
  await applyCondition("Added on", condition, values)
  await expect.poll(visibleNames).toEqual(kept)
})

test("the value input's placeholder names the column and the chosen condition", async () => {
  await renderProducts()

  let filter = await openFilter("Name")
  const value = filter.getByRole("textbox", { name: "Value" })
  await expect.element(value).toHaveAttribute("placeholder", "Name contains…")
  await filter
    .getByRole("combobox", { name: "Condition" })
    .selectOptions("Doesn't contain")
  await expect
    .element(value)
    .toHaveAttribute("placeholder", "Name doesn't contain…")
  await userEvent.keyboard("{Escape}")

  filter = await openFilter("Stock")
  await filter
    .getByRole("combobox", { name: "Condition" })
    .selectOptions("Between")
  await expect
    .element(filter.getByRole("spinbutton", { name: "From" }))
    .toHaveAttribute("placeholder", "From")
  await expect
    .element(filter.getByRole("spinbutton", { name: "To" }))
    .toHaveAttribute("placeholder", "To")
})

test("two conditions combine with AND or OR", async () => {
  await renderProducts()
  const filter = await openFilter("Stock")
  await filter
    .getByRole("combobox", { name: "Condition", exact: true })
    .selectOptions("Less than")
  await filter.getByLabelText("Value", { exact: true }).fill("10")
  await filter
    .getByRole("combobox", { name: "Second condition" })
    .selectOptions("Greater than")
  await filter.getByLabelText("Second value").fill("30")

  await expect.poll(visibleNames).toEqual([])
  await filter.getByText("OR", { exact: true }).click()
  await expect.element(filter.getByRole("radio", { name: "OR" })).toBeChecked()
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Oak Desk"])
  await filter.getByText("AND", { exact: true }).click()
  await expect.poll(visibleNames).toEqual([])
})

const startsWithQ: ConditionFilterModel = {
  kind: "condition",
  join: "and",
  conditions: [{ condition: "startsWith", values: ["q"] }],
}

test("filter state can be controlled from outside and the consumer receives each model", async () => {
  const onChange = vi.fn<(filters: ColumnFiltersState) => void>()
  function ControlledProducts() {
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([
      { id: "name", value: startsWithQ },
    ])
    return (
      <>
        <button type="button" onClick={() => setColumnFilters([])}>
          Clear all filters
        </button>
        <DataGrid
          aria-label="Products"
          data={products}
          columns={productColumns}
          getRowId={(product) => product.id}
          style={{ height: 400, width: 700 }}
          state={{ columnFilters }}
          onColumnFiltersChange={(updater) => {
            const next = functionalUpdate(updater, columnFilters)
            onChange(next)
            setColumnFilters(next)
          }}
        />
      </>
    )
  }
  const screen = await render(<ControlledProducts />)

  await expect.poll(visibleNames).toEqual(["Quiet Chair"])
  await expect
    .element(screen.getByRole("button", { name: "Filter Name (filtered)" }))
    .toBeVisible()

  const filter = await openFilter("Stock")
  await filter
    .getByRole("combobox", { name: "Condition", exact: true })
    .selectOptions("Greater than")
  await filter.getByLabelText("Value", { exact: true }).fill("20")
  await expect.poll(visibleNames).toEqual([])
  expect(onChange).toHaveBeenLastCalledWith([
    { id: "name", value: startsWithQ },
    {
      id: "stock",
      value: {
        kind: "condition",
        join: "and",
        conditions: [{ condition: "greaterThan", values: [20] }],
      },
    },
  ])

  await screen.getByRole("button", { name: "Clear all filters" }).click()
  await expect.poll(visibleNames).toHaveLength(5)
  await expect
    .element(screen.getByRole("button", { name: "Filter Name", exact: true }))
    .toBeVisible()
})

test("Clear removes the column's filter", async () => {
  await renderProducts()
  const filter = await openFilter("Name")
  await filter.getByLabelText("Value", { exact: true }).fill("lamp")
  await expect.poll(visibleNames).toHaveLength(2)

  await filter.getByRole("button", { name: "Clear" }).click()
  await expect.poll(visibleNames).toHaveLength(5)
  await expect
    .element(filter.getByLabelText("Value", { exact: true }))
    .toHaveValue("")
})

test("quick search keeps rows where a searchable column shows the text", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      quickSearch
      data={products}
      columns={[
        ...productColumns.slice(0, 2),
        { ...productColumns[2]!, enableGlobalFilter: false },
      ]}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
    />
  )
  const search = screen.getByRole("searchbox", { name: "Search" })

  await search.fill("LAMP")
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp"])
  await search.fill("40")
  await expect.poll(visibleNames).toEqual(["Oak Desk"])
  await search.fill("2024")
  await expect.poll(visibleNames).toEqual([])
  await search.clear()
  await expect.poll(visibleNames).toHaveLength(5)
})

test("quick search matches the displayed text and can be controlled from outside", async () => {
  const onGlobalFilterChange = vi.fn()
  const screen = await render(
    <DataGrid
      aria-label="Products"
      quickSearch
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
      state={{ globalFilter: "mar 5" }}
      onGlobalFilterChange={onGlobalFilterChange}
    />
  )

  await expect.poll(visibleNames).toEqual(["Quiet Chair"])
  await expect
    .element(screen.getByRole("searchbox", { name: "Search" }))
    .toHaveValue("mar 5")
  await screen.getByRole("searchbox", { name: "Search" }).fill("oak")
  await expect.poll(() => onGlobalFilterChange.mock.lastCall?.[0]).toBe("oak")
})

const ratingFilter: FilterTypeDefinition<number> = {
  inputType: "number",
  parse: (value) => (value == null || value === "" ? null : Number(value)),
  conditions: {
    atLeast: {
      label: "At least",
      test: (value, [min]) => value !== null && value >= min!,
    },
  },
}

test("custom filter types and conditions can be registered", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={[
        productColumns[0]!,
        { accessorKey: "stock", header: "Stock", dataType: "rating" },
      ]}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
      dataTypes={{
        rating: {
          format: (value) => `${String(value)} stars`,
          filterType: "rating",
        },
      }}
      filterTypes={{
        rating: ratingFilter,
        text: {
          ...builtInFilterTypes.text,
          conditions: {
            ...builtInFilterTypes.text.conditions,
            matches: {
              label: "Matches pattern",
              test: (value, [pattern]) =>
                value !== null && new RegExp(pattern!).test(value),
            },
          },
        },
      }}
    />
  )

  await applyCondition("Name", "Matches pattern", ["^(red|oak)"])
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Oak Desk"])
  await page.getByRole("button", { name: "Clear" }).click()
  await userEvent.keyboard("{Escape}")
  await expect
    .element(page.getByRole("dialog", { name: "Filter Name" }))
    .not.toBeInTheDocument()

  const stock = await openFilter("Stock")
  const condition = stock.getByRole("combobox", {
    name: "Condition",
    exact: true,
  })
  await expect.element(condition).toHaveTextContent("At least")
  expect(condition.element().querySelectorAll("option")).toHaveLength(1)
  await stock.getByLabelText("Value", { exact: true }).fill("25")
  await expect.poll(visibleNames).toEqual(["Blue Lamp", "Oak Desk"])
})

test("the headless hook filters by a filter model that survives JSON", async () => {
  const model: ConditionFilterModel = {
    kind: "condition",
    join: "or",
    conditions: [
      { condition: "lessThan", values: ["2024-02-01"] },
      { condition: "between", values: ["2024-06-01", "2024-06-30"] },
    ],
  }
  const { result } = await renderHook(() =>
    useDataGrid({
      data: products,
      columns: productColumns,
      getRowId: (product) => product.id,
      state: {
        columnFilters: JSON.parse(
          JSON.stringify([{ id: "addedOn", value: model }])
        ) as ColumnFiltersState,
        globalFilter: "lamp",
      },
    })
  )

  expect(result.current.getRowModel().rows.map((row) => row.id)).toEqual([
    "1",
    "3",
  ])
  expect(result.current.getColumn("addedOn")?.getFilterType()).toBe("date")
  expect(result.current.getColumn("addedOn")?.getIsFiltered()).toBe(true)
})

test("typing in a header's filter neither sorts nor moves the column", async () => {
  const screen = await renderProducts()
  const grid = screen.getByRole("grid", { name: "Products" })
  const filter = await openFilter("Name")
  await filter.getByLabelText("Value", { exact: true }).click()
  await userEvent.keyboard("oak desk")

  await expect.poll(visibleNames).toEqual(["Oak Desk"])
  await expect
    .element(grid.getByRole("columnheader").first())
    .toHaveAccessibleName("Name")
  await expect
    .element(grid.getByRole("columnheader", { name: "Name" }))
    .not.toHaveAttribute("aria-sort")
})

test("a column with its own filter function has no Condition Filter button", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={[
        {
          accessorKey: "name",
          header: "Name",
          filterFn: (row, id, value: string) =>
            String(row.getValue(id)).startsWith(value),
        },
        productColumns[1]!,
      ]}
      style={{ height: 400, width: 700 }}
    />
  )

  await expect
    .element(screen.getByRole("button", { name: "Filter Stock", exact: true }))
    .toBeVisible()
  expect(
    screen.getByRole("button", { name: "Filter Name", exact: true }).query()
  ).toBeNull()
})

test("a plain filter value keeps TanStack's automatic filter", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 700 }}
      initialState={{ columnFilters: [{ id: "name", value: "LAMP" }] }}
    />
  )

  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp"])
})

test("opening another column's filter while one is open shows the new one", async () => {
  await renderProducts()
  const name = await openFilter("Name")
  await name.getByRole("textbox", { name: "Value" }).fill("lamp")

  const stock = await openFilter("Stock")
  await stock.getByLabelText("Value", { exact: true }).fill("25")

  await expect.element(stock).toBeVisible()
  await expect.poll(visibleNames).toEqual(["Blue Lamp"])
})

test("a Yes/No column's filter starts at Any and follows filters set elsewhere", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={[
        { id: "1", name: "Lamp", active: true },
        { id: "2", name: "Chair", active: false },
      ]}
      columns={[
        { accessorKey: "name", header: "Name" },
        { accessorKey: "active", header: "Active", dataType: "boolean" },
      ]}
      getRowId={(product) => product.id}
      enableFilterRow
      style={{ height: 400, width: 700 }}
    />
  )
  const filter = await openFilter("Active")
  const condition = filter.getByRole("combobox", {
    name: "Condition",
    exact: true,
  })
  await expect.element(condition).toHaveDisplayValue("Any")
  expect(filter.getByRole("textbox").query()).toBeNull()
  expect(visibleNames()).toEqual(["Lamp", "Chair"])

  await condition.selectOptions("No")
  await expect.poll(visibleNames).toEqual(["Chair"])
  const second = filter.getByRole("combobox").nth(1)
  await expect.element(second).toHaveDisplayValue("Any")
  await condition.selectOptions("Any")
  await expect.poll(visibleNames).toEqual(["Lamp", "Chair"])

  await condition.selectOptions("Yes")
  await expect.poll(visibleNames).toEqual(["Lamp"])
  await filter.getByRole("button", { name: "Clear" }).click()
  await expect.element(condition).toHaveDisplayValue("Any")
  await expect.poll(visibleNames).toEqual(["Lamp", "Chair"])

  await userEvent.keyboard("{Escape}")
  await page
    .getByRole("combobox", { name: "Active filter" })
    .selectOptions("Yes")
  await page
    .getByRole("button", { name: "Filter Active (filtered)", exact: true })
    .click()
  await expect.element(condition).toHaveDisplayValue("Yes")
})
