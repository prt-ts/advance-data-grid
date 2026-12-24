import {
  DataGrid,
  type ColumnFiltersState,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { functionalUpdate } from "@tanstack/react-table"
import { useState, type ComponentProps } from "react"
import { expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  stock: number | null
  addedOn: Date
  active: boolean
}

const products: Product[] = [
  {
    id: "1",
    name: "Red Lamp",
    stock: 3,
    addedOn: new Date(2024, 0, 10),
    active: true,
  },
  {
    id: "2",
    name: "Quiet Chair",
    stock: 12,
    addedOn: new Date(2024, 2, 5),
    active: false,
  },
  {
    id: "3",
    name: "Blue Lamp",
    stock: 25,
    addedOn: new Date(2024, 5, 20),
    active: true,
  },
  {
    id: "4",
    name: "Oak Desk",
    stock: 40,
    addedOn: new Date(2024, 11, 24),
    active: false,
  },
]

const productColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", dataType: "text" },
  { accessorKey: "stock", header: "Stock", dataType: "number" },
  { accessorKey: "addedOn", header: "Added on", dataType: "date" },
  { accessorKey: "active", header: "Active", dataType: "boolean" },
]

function Products({
  onFiltersChange,
  ...props
}: Partial<ComponentProps<typeof DataGrid<Product>>> & {
  onFiltersChange?: (filters: ColumnFiltersState) => void
}) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  return (
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      enableFilterRow
      state={{ columnFilters }}
      onColumnFiltersChange={(updater) => {
        const next = functionalUpdate(updater, columnFilters)
        setColumnFilters(next)
        onFiltersChange?.(next)
      }}
      style={{ height: 400, width: 700 }}
      {...props}
    />
  )
}

function visibleNames() {
  const grid = page.getByRole("grid", { name: "Products" }).element()
  return Array.from(
    grid.querySelectorAll('[data-slot="data-grid-cell"][aria-colindex="1"]'),
    (cell) => cell.textContent
  )
}

test("typing in the Filter Row filters the column and the consumer receives a Condition Filter", async () => {
  const onFiltersChange = vi.fn<(filters: ColumnFiltersState) => void>()
  const screen = await render(<Products onFiltersChange={onFiltersChange} />)
  const grid = screen.getByRole("grid", { name: "Products" })

  await grid.getByRole("textbox", { name: "Name filter" }).fill("lamp")

  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp"])
  expect(onFiltersChange).toHaveBeenLastCalledWith([
    {
      id: "name",
      value: {
        kind: "condition",
        join: "and",
        conditions: [{ condition: "contains", values: ["lamp"] }],
      },
    },
  ])
  await expect.element(grid).toHaveAttribute("aria-rowcount", "4")
})

test("the Filter Row and the column's filter menu show the same filter", async () => {
  const screen = await render(<Products />)
  const grid = screen.getByRole("grid", { name: "Products" })

  await page.getByRole("button", { name: "Filter Name", exact: true }).click()
  const menu = page.getByRole("dialog", { name: "Filter Name" })
  await menu
    .getByRole("combobox", { name: "Condition", exact: true })
    .selectOptions("Starts with")
  await menu.getByRole("textbox", { name: "Value", exact: true }).fill("blue")

  const input = grid.getByRole("textbox", { name: "Name filter" })
  await expect.element(input).toHaveValue("blue")
  await expect.element(input).toHaveAttribute("placeholder", "Starts with")

  await input.fill("quiet")
  await expect.poll(visibleNames).toEqual(["Quiet Chair"])
  await expect
    .element(menu.getByRole("textbox", { name: "Value", exact: true }))
    .toHaveValue("quiet")
  await expect
    .element(menu.getByRole("combobox", { name: "Condition", exact: true }))
    .toHaveValue("startsWith")
})

test("Filter Row inputs suit each column's data type", async () => {
  const onFiltersChange = vi.fn<(filters: ColumnFiltersState) => void>()
  const screen = await render(<Products onFiltersChange={onFiltersChange} />)
  const grid = screen.getByRole("grid", { name: "Products" })

  const stock = grid.getByRole("spinbutton", { name: "Stock filter" })
  await expect.element(stock).toHaveAttribute("placeholder", "Equals")
  await stock.fill("12")
  await expect.poll(visibleNames).toEqual(["Quiet Chair"])
  expect(onFiltersChange).toHaveBeenLastCalledWith([
    {
      id: "stock",
      value: {
        kind: "condition",
        join: "and",
        conditions: [{ condition: "equals", values: [12] }],
      },
    },
  ])
  await stock.fill("")
  await expect.poll(visibleNames).toHaveLength(4)

  const addedOn = grid.getByLabelText("Added on filter", { exact: true }).nth(1)
  await expect.element(addedOn).toHaveAttribute("type", "date")
  await addedOn.fill("2024-06-20")
  await expect.poll(visibleNames).toEqual(["Blue Lamp"])
  await addedOn.fill("")

  const active = grid.getByRole("combobox", { name: "Active filter" })
  await expect.element(active).toHaveValue("")
  await active.selectOptions("No")
  await expect.poll(visibleNames).toEqual(["Quiet Chair", "Oak Desk"])
  expect(onFiltersChange).toHaveBeenLastCalledWith([
    {
      id: "active",
      value: {
        kind: "condition",
        join: "and",
        conditions: [{ condition: "isFalse" }],
      },
    },
  ])
  await active.selectOptions("Any")
  await expect.poll(visibleNames).toHaveLength(4)
})

test("a filter the Filter Row can't edit shows as read-only text", async () => {
  const screen = await render(
    <Products
      initialState={{
        columnFilters: [
          {
            id: "name",
            value: {
              kind: "condition",
              join: "or",
              conditions: [
                { condition: "contains", values: ["lamp"] },
                { condition: "equals", values: ["oak desk"] },
              ],
            },
          },
          {
            id: "stock",
            value: {
              kind: "condition",
              join: "and",
              conditions: [{ condition: "between", values: [1, 30] }],
            },
          },
        ],
      }}
      state={undefined}
      onColumnFiltersChange={undefined}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })

  const name = grid.getByRole("textbox", { name: "Name filter" })
  await expect.element(name).toHaveValue("Contains lamp or Equals oak desk")
  await expect.element(name).toHaveAttribute("readonly")
  await expect
    .element(grid.getByRole("textbox", { name: "Stock filter" }))
    .toHaveValue("Between 1 – 30")
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp"])
})

test("the Filter Row can be turned off per column", async () => {
  const screen = await render(
    <Products
      columns={[
        { ...productColumns[0]!, enableFilterRow: false },
        {
          ...productColumns[1]!,
          filterFn: (row, id, value) => row.getValue(id) === value,
        },
        productColumns[2]!,
      ]}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })

  await expect
    .element(grid.getByLabelText("Added on filter", { exact: true }).nth(1))
    .toBeVisible()
  expect(grid.getByLabelText("Name filter").query()).toBeNull()
  expect(grid.getByLabelText("Stock filter").query()).toBeNull()
  expect(
    grid.getByRole("columnheader", { name: "No filter" }).elements()
  ).toHaveLength(2)
  await expect
    .element(grid.getByRole("button", { name: "Filter Name", exact: true }))
    .toBeVisible()
})

test("without enableFilterRow there is no Filter Row", async () => {
  const screen = await render(<Products enableFilterRow={false} />)
  const grid = screen.getByRole("grid", { name: "Products" })
  await expect.element(grid).toHaveAttribute("aria-rowcount", "5")
  expect(grid.getByLabelText("Name filter").query()).toBeNull()
})

test("the Filter Row stays aligned with pinned and scrolled columns", async () => {
  interface Wide {
    id: string
    [key: string]: string
  }
  const columns: DataGridColumnDef<Wide>[] = Array.from(
    { length: 30 },
    (_, i) => ({ accessorKey: `c${i}`, header: `C${i}`, size: 120 })
  )
  const data: Wide[] = [
    {
      id: "1",
      ...Object.fromEntries(columns.map((_, i) => [`c${i}`, `v${i}`])),
    },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Wide"
      data={data}
      columns={columns}
      getRowId={(row) => row.id}
      enableFilterRow
      initialState={{ columnPinning: { start: ["c0"], end: ["c29"] } }}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Wide" })
  const scroller = grid.element() as HTMLElement
  scroller.scrollLeft = 1500

  const filter = grid.getByRole("textbox", { name: "C14 filter" })
  await expect.element(filter).toBeInTheDocument()
  const aligned = (column: string) => {
    const header = scroller.querySelector(
      `[data-slot="data-grid-header-cell"][data-column-id="${column}"]`
    )!
    const input = page.getByRole("textbox", {
      name: `${column.toUpperCase()} filter`,
    })
    const cell = input.element().closest('[role="columnheader"]')!
    const a = header.getBoundingClientRect()
    const b = cell.getBoundingClientRect()
    // the row's edge, not the cell's: a border may sit between them
    const row = header.closest('[role="row"]')!.getBoundingClientRect()
    return [b.left - a.left, b.width - a.width, b.top - row.bottom]
  }
  for (const column of ["c0", "c14", "c29"]) {
    await expect.poll(() => aligned(column)).toEqual([0, 0, 0])
  }
  const start = scroller
    .querySelector('[data-slot="data-grid-filter-row-cell"]')!
    .getBoundingClientRect()
  expect(start.left).toBe(
    scroller.getBoundingClientRect().left + scroller.clientLeft
  )
})

test("the keyboard reaches the Filter Row between the headers and the rows", async () => {
  const screen = await render(<Products />)
  const grid = screen.getByRole("grid", { name: "Products" })
  const filterCell = grid.getByRole("columnheader", { name: "Name filter" })
  const input = grid.getByRole("textbox", { name: "Name filter" })

  await grid.getByRole("gridcell", { name: "Red Lamp" }).click()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(filterCell).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect
    .element(grid.getByRole("columnheader", { name: "Name", exact: true }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(filterCell).toHaveFocus()

  await userEvent.keyboard("{Enter}")
  await expect.element(input).toHaveFocus()
  await userEvent.keyboard("desk{ArrowLeft}{Home}")
  await expect.element(input).toHaveFocus()
  await expect.poll(visibleNames).toEqual(["Oak Desk"])
  await userEvent.keyboard("{Escape}")
  await expect.element(filterCell).toHaveFocus()

  await userEvent.keyboard("{ArrowRight}")
  const stockCell = grid.getByRole("columnheader", { name: "Stock filter" })
  await expect.element(stockCell).toHaveFocus()
  await userEvent.keyboard("4")
  await expect
    .element(grid.getByRole("spinbutton", { name: "Stock filter" }))
    .toHaveValue(4)
  await userEvent.keyboard("0{Escape}{ArrowDown}")
  await expect.element(grid.getByRole("gridcell", { name: "40" })).toHaveFocus()
  expect(
    grid
      .getByRole("columnheader", { name: "Name", exact: true })
      .element()
      .getAttribute("aria-sort")
  ).toBeNull()
})

test("a Set Filter shows in the Filter Row as how many values it keeps", async () => {
  const screen = await render(
    <Products
      columns={[
        { ...productColumns[0]!, filter: "set" },
        ...productColumns.slice(1),
      ]}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })
  await page.getByRole("button", { name: "Filter Name", exact: true }).click()
  const filter = page.getByRole("dialog", { name: "Filter Name" })
  await filter.getByRole("checkbox", { name: "Oak Desk" }).click()
  await expect
    .poll(visibleNames)
    .toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp"])

  const name = grid.getByRole("textbox", { name: "Name filter" })
  await expect.element(name).toHaveValue("3 selected")
  await expect.element(name).toHaveAttribute("readonly")
})

test("with Column Groups the keyboard moves through every header row, then the Filter Row, then the rows", async () => {
  const screen = await render(
    <Products
      columns={[
        productColumns[0]!,
        {
          id: "inventory",
          header: "Inventory",
          columns: productColumns.slice(1),
        },
      ]}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })
  const header = (name: string) =>
    grid.getByRole("columnheader", { name, exact: true })
  const stockFilter = header("Stock filter")
  await expect.element(stockFilter).toBeVisible()
  expect(
    stockFilter.element().closest('[role="row"]')?.getAttribute("aria-rowindex")
  ).toBe("3")

  await grid.getByRole("gridcell", { name: "3", exact: true }).click()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(stockFilter).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("Stock")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("Inventory")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(header("Stock")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(stockFilter).toHaveFocus()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(header("Name filter")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("Name")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{ArrowDown}")
  await expect
    .element(grid.getByRole("gridcell", { name: "Red Lamp" }))
    .toHaveFocus()
})
