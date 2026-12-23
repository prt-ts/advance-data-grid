import {
  DataGrid,
  type AdvancedFilterModel,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  functionalUpdate,
  useDataGrid,
  type Updater,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  category: string
  stock: number | null
  addedOn: Date
}

const products: Product[] = [
  {
    id: "1",
    name: "Red Lamp",
    category: "Lighting",
    stock: 3,
    addedOn: new Date(2024, 0, 10),
  },
  {
    id: "2",
    name: "Quiet Chair",
    category: "Seating",
    stock: 12,
    addedOn: new Date(2024, 2, 5),
  },
  {
    id: "3",
    name: "Blue Lamp",
    category: "Lighting",
    stock: 25,
    addedOn: new Date(2024, 5, 20),
  },
  {
    id: "4",
    name: "Tall Stool",
    category: "Seating",
    stock: null,
    addedOn: new Date(2024, 8, 1),
  },
  {
    id: "5",
    name: "Oak Desk",
    category: "Desks",
    stock: 40,
    addedOn: new Date(2024, 11, 24),
  },
]

const productColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name", dataType: "text" },
  { accessorKey: "category", header: "Category", dataType: "text" },
  { accessorKey: "stock", header: "Stock", dataType: "number" },
  { accessorKey: "addedOn", header: "Added on", dataType: "date" },
]

function visibleNames() {
  const grid = page.getByRole("grid", { name: "Products" }).element()
  return Array.from(
    grid.querySelectorAll('[data-slot="data-grid-cell"][aria-colindex="1"]'),
    (cell) => cell.textContent
  )
}

// Lighting with stock over 10, or anything added before March.
const lightingOrEarly: AdvancedFilterModel = {
  kind: "group",
  join: "or",
  children: [
    {
      kind: "group",
      join: "and",
      children: [
        {
          kind: "condition",
          columnId: "category",
          condition: "equals",
          values: ["lighting"],
        },
        {
          kind: "condition",
          columnId: "stock",
          condition: "greaterThan",
          values: [10],
        },
      ],
    },
    {
      kind: "condition",
      columnId: "addedOn",
      condition: "lessThan",
      values: ["2024-03-01"],
    },
  ],
}

test("an Advanced Filter combines conditions across columns with nested AND and OR groups", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      initialState={{ advancedFilter: lightingOrEarly }}
      style={{ height: 400, width: 700 }}
    />
  )
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp"])
})

test("a row shows only when it passes the column filters, Quick Search and the Advanced Filter", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      quickSearch
      initialState={{
        advancedFilter: lightingOrEarly,
        columnFilters: [
          {
            id: "stock",
            value: {
              kind: "condition",
              join: "and",
              conditions: [{ condition: "greaterThan", values: [5] }],
            },
          },
        ],
      }}
      style={{ height: 400, width: 700 }}
    />
  )
  await expect.poll(visibleNames).toEqual(["Blue Lamp"])

  await page.getByRole("searchbox", { name: "Search" }).fill("red")
  await expect.poll(visibleNames).toEqual([])
})

test("incomplete conditions and empty groups filter nothing", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      initialState={{
        advancedFilter: {
          kind: "group",
          join: "and",
          children: [
            { kind: "condition", columnId: "stock", condition: "greaterThan" },
            { kind: "group", join: "or", children: [] },
            {
              kind: "condition",
              columnId: "missing",
              condition: "equals",
              values: ["x"],
            },
          ],
        },
      }}
      style={{ height: 400, width: 700 }}
    />
  )
  await expect
    .poll(visibleNames)
    .toEqual(["Red Lamp", "Quiet Chair", "Blue Lamp", "Tall Stool", "Oak Desk"])
})

test("Advanced Filter state can be controlled from outside and survives JSON", async () => {
  const saved = JSON.parse(
    JSON.stringify(lightingOrEarly)
  ) as AdvancedFilterModel

  function Controlled() {
    const [advancedFilter, setAdvancedFilter] =
      useState<AdvancedFilterModel | null>(saved)
    return (
      <>
        <button type="button" onClick={() => setAdvancedFilter(null)}>
          Reset
        </button>
        <DataGrid
          aria-label="Products"
          data={products}
          columns={productColumns}
          getRowId={(product) => product.id}
          state={{ advancedFilter }}
          onAdvancedFilterChange={(
            updater: Updater<AdvancedFilterModel | null>
          ) => {
            setAdvancedFilter(functionalUpdate(updater, advancedFilter))
          }}
          style={{ height: 400, width: 700 }}
        />
      </>
    )
  }

  await render(<Controlled />)
  await expect.poll(visibleNames).toEqual(["Red Lamp", "Blue Lamp"])

  await page.getByRole("button", { name: "Reset" }).click()
  await expect.poll(visibleNames).toHaveLength(5)
})

test("Clear filters in the empty state clears the Advanced Filter too", async () => {
  const onAdvancedFilterChange = vi.fn()
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      initialState={{
        advancedFilter: {
          kind: "group",
          join: "and",
          children: [
            {
              kind: "condition",
              columnId: "name",
              condition: "contains",
              values: ["sofa"],
            },
          ],
        },
      }}
      onAdvancedFilterChange={onAdvancedFilterChange}
      style={{ height: 400, width: 700 }}
    />
  )
  const grid = page.getByRole("grid", { name: "Products" })
  await grid.getByRole("button", { name: "Clear filters" }).click()
  expect(onAdvancedFilterChange).toHaveBeenCalled()
  expect(
    functionalUpdate(onAdvancedFilterChange.mock.lastCall![0], lightingOrEarly)
  ).toBeNull()
})

interface FileNode {
  id: string
  name: string
  size: number
  children?: FileNode[]
}

const files: FileNode[] = [
  {
    id: "docs",
    name: "Documents",
    size: 30,
    children: [
      { id: "plan", name: "plan.txt", size: 20 },
      { id: "notes", name: "notes.md", size: 10 },
    ],
  },
  { id: "readme", name: "README", size: 1 },
]

test("in Tree Data a row matching the Advanced Filter keeps its parents", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Files"
      data={files}
      columns={[
        { accessorKey: "name", header: "Name" },
        { accessorKey: "size", header: "Size", dataType: "number" },
      ]}
      getRowId={(file) => file.id}
      getSubRows={(file) => file.children}
      initialState={{
        expanded: true,
        advancedFilter: {
          kind: "group",
          join: "and",
          children: [
            {
              kind: "condition",
              columnId: "name",
              condition: "endsWith",
              values: [".md"],
            },
          ],
        },
      }}
      style={{ height: 400, width: 600 }}
    />
  )
  const tree = screen.getByRole("treegrid", { name: "Files" })
  await expect
    .element(tree.getByRole("row", { name: /Documents/ }))
    .toBeVisible()
  await expect
    .element(tree.getByRole("row", { name: /notes\.md/ }))
    .toBeVisible()
  expect(tree.getByRole("row", { name: /plan\.txt/ }).query()).toBeNull()
  expect(tree.getByRole("row", { name: /README/ }).query()).toBeNull()
})

async function openBuilder() {
  await page
    .getByRole("button", { name: "Advanced filter", exact: true })
    .click()
  const dialog = page.getByRole("dialog", { name: "Advanced filter" })
  await expect.element(dialog).toBeVisible()
  return dialog
}

test("users build nested AND/OR groups across columns and the consumer receives the model", async () => {
  const onAdvancedFilterChange = vi.fn()
  function Builder() {
    const [advancedFilter, setAdvancedFilter] =
      useState<AdvancedFilterModel | null>(null)
    return (
      <DataGrid
        aria-label="Products"
        data={products}
        columns={productColumns}
        getRowId={(product) => product.id}
        advancedFilter
        state={{ advancedFilter }}
        onAdvancedFilterChange={(
          updater: Updater<AdvancedFilterModel | null>
        ) => {
          const next = functionalUpdate(updater, advancedFilter)
          onAdvancedFilterChange(next)
          setAdvancedFilter(next)
        }}
        style={{ height: 400, width: 700 }}
      />
    )
  }
  await render(<Builder />)
  const builder = await openBuilder()

  await builder.getByRole("button", { name: "Add condition" }).click()
  const first = builder.getByRole("group", { name: "Condition 1" })
  await first
    .getByRole("combobox", { name: "Column" })
    .selectOptions("Category")
  await first
    .getByRole("combobox", { name: "Condition" })
    .selectOptions("Equals")
  await first.getByRole("textbox", { name: "Value" }).fill("seating")
  await expect.poll(visibleNames).toEqual(["Quiet Chair", "Tall Stool"])

  await builder
    .getByRole("combobox", { name: "Match" })
    .selectOptions("Any (OR)")
  await builder.getByRole("button", { name: "Add group" }).click()
  const group = builder.getByRole("group", { name: "Group 2" })
  await group.getByRole("button", { name: "Add condition" }).click()
  const nested = [
    group.getByRole("group", { name: "Condition 1" }),
    group.getByRole("group", { name: "Condition 2" }),
  ]
  await nested[0]!
    .getByRole("combobox", { name: "Column" })
    .selectOptions("Name")
  await nested[0]!.getByRole("textbox", { name: "Value" }).fill("lamp")
  await nested[1]!
    .getByRole("combobox", { name: "Column" })
    .selectOptions("Stock")
  await nested[1]!
    .getByRole("combobox", { name: "Condition" })
    .selectOptions("Greater than")
  await nested[1]!.getByRole("spinbutton", { name: "Value" }).fill("10")

  await expect
    .poll(visibleNames)
    .toEqual(["Quiet Chair", "Blue Lamp", "Tall Stool"])
  expect(onAdvancedFilterChange.mock.lastCall![0]).toEqual({
    kind: "group",
    join: "or",
    children: [
      {
        kind: "condition",
        columnId: "category",
        condition: "equals",
        values: ["seating"],
      },
      {
        kind: "group",
        join: "and",
        children: [
          {
            kind: "condition",
            columnId: "name",
            condition: "contains",
            values: ["lamp"],
          },
          {
            kind: "condition",
            columnId: "stock",
            condition: "greaterThan",
            values: [10],
          },
        ],
      },
    ],
  })
  await expect
    .element(page.getByRole("button", { name: "Advanced filter (filtered)" }))
    .toBeInTheDocument()

  await nested[0]!.getByRole("button", { name: "Remove condition" }).click()
  await expect
    .poll(visibleNames)
    .toEqual(["Quiet Chair", "Blue Lamp", "Tall Stool", "Oak Desk"])
  await group.getByRole("button", { name: "Remove group" }).click()
  await expect.poll(visibleNames).toEqual(["Quiet Chair", "Tall Stool"])
})

async function tabTo(name: string) {
  for (let i = 0; i < 10; i++) {
    const active = document.activeElement
    if (
      active?.getAttribute("aria-label") === name ||
      active?.textContent === name
    )
      return
    await userEvent.keyboard("{Tab}")
  }
  throw new Error(`Tab never reached ${name}`)
}

test("the builder can be used fully from the keyboard", async () => {
  await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      advancedFilter
      style={{ height: 400, width: 700 }}
    />
  )
  const button = page.getByRole("button", {
    name: "Advanced filter",
    exact: true,
  })
  ;(button.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  const builder = page.getByRole("dialog", { name: "Advanced filter" })
  await expect.element(builder).toBeVisible()

  await tabTo("Add condition")
  await userEvent.keyboard("{Enter}")
  const condition = builder.getByRole("group", { name: "Condition 1" })
  await expect
    .element(condition.getByRole("combobox", { name: "Column" }))
    .toHaveFocus()
  await userEvent.keyboard("Cat")
  await expect
    .element(condition.getByRole("combobox", { name: "Column" }))
    .toHaveValue("category")
  await userEvent.keyboard("{Tab}E")
  await expect
    .element(condition.getByRole("combobox", { name: "Condition" }))
    .toHaveValue("equals")
  await userEvent.keyboard("{Tab}seating")
  await expect.poll(visibleNames).toEqual(["Quiet Chair", "Tall Stool"])

  await userEvent.keyboard("{Tab}{Enter}")
  await expect
    .element(builder.getByRole("button", { name: "Add condition" }))
    .toHaveFocus()
  await expect.poll(visibleNames).toHaveLength(5)

  await userEvent.keyboard("{Escape}")
  await expect.element(builder).not.toBeInTheDocument()
  await expect.element(button).toHaveFocus()
})

test("with manual filtering the rows stay and the active model leaves out unfinished conditions", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: products,
      columns: productColumns,
      manualFiltering: true,
      initialState: {
        advancedFilter: {
          kind: "group",
          join: "or",
          children: [
            {
              kind: "condition",
              columnId: "stock",
              condition: "greaterThan",
              values: [10],
            },
            { kind: "condition", columnId: "name", condition: "contains" },
            { kind: "group", join: "and", children: [] },
          ],
        },
      },
    })
  )
  expect(result.current.getRowModel().rows).toHaveLength(5)
  expect(result.current.getIsAdvancedFiltered()).toBe(true)
  expect(
    JSON.parse(JSON.stringify(result.current.getActiveAdvancedFilter()))
  ).toEqual({
    kind: "group",
    join: "or",
    children: [
      {
        kind: "condition",
        columnId: "stock",
        condition: "greaterThan",
        values: [10],
      },
    ],
  })
})
