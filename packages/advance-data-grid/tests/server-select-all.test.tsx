import "./host-theme.css"

import {
  createRowSelectionColumn,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  useDataGrid,
  type DataGridDataSource,
} from "@prt-ts/advance-data-grid/headless"
import type { ColumnFiltersState } from "@tanstack/react-table"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
}

const orders: Order[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `o${index + 1}`,
  product: `Product ${index + 1}`,
}))

const columns: DataGridColumnDef<Order>[] = [
  createRowSelectionColumn<Order>(),
  { accessorKey: "id", header: "Id", size: 130 },
  { accessorKey: "product", header: "Product", size: 180 },
]

const defaultSource = createInMemoryDataSource(orders)

function ServerGrid({
  dataSource = defaultSource,
  columnFilters = [],
}: {
  dataSource?: DataGridDataSource<Order>
  columnFilters?: ColumnFiltersState
}) {
  const grid = useDataGrid({
    columns,
    dataSource,
    serverBlockSize: 50,
    getRowId: (order) => order.id,
    enableRowSelection: true,
    initialState: { columnFilters },
  })
  return (
    <>
      <DataGridRoot
        grid={grid}
        aria-label="Orders"
        style={{ height: 300, width: 400 }}
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <output aria-label="Selection model">
        {JSON.stringify(grid.getRowSelectionModel())}
      </output>
      <button type="button" onClick={() => grid.setGlobalFilter("Product 2")}>
        Search
      </button>
    </>
  )
}

const row = (screen: Awaited<ReturnType<typeof render>>, id: string) =>
  screen.getByRole("row", { name: new RegExp(`^Select row ${id} `) })

const selectAll = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole("checkbox", { name: "Select all rows" })

const model = (screen: Awaited<ReturnType<typeof render>>) =>
  JSON.parse(
    screen.getByRole("status", { name: "Selection model" }).element()
      .textContent ?? ""
  ) as unknown

const scrollTo = (screen: Awaited<ReturnType<typeof render>>, row: number) => {
  ;(screen.getByRole("grid").element() as HTMLElement).scrollTop = 36 * row
}

test("select-all offers the loaded rows, which leaves later blocks unselected", async () => {
  const screen = await render(<ServerGrid />)
  await expect.element(row(screen, "o1")).toBeVisible()

  await selectAll(screen).click()
  await expect
    .element(screen.getByRole("menuitem", { name: "Select all matching rows" }))
    .toBeVisible()
  await screen.getByRole("menuitem", { name: "Select loaded rows" }).click()

  await expect
    .element(row(screen, "o1"))
    .toHaveAttribute("aria-selected", "true")
  expect(model(screen)).toEqual({
    kind: "rows",
    rowIds: orders.slice(0, 50).map((order) => order.id),
  })

  scrollTo(screen, 60)
  await expect
    .element(row(screen, "o62"))
    .toHaveAttribute("aria-selected", "false")
  await expect
    .element(selectAll(screen))
    .toHaveAttribute("aria-checked", "mixed")
})

const productFilter = [{ id: "product", value: "Product 1" }]

test("all matching is reported as the filter plus exclusions and covers blocks loaded later", async () => {
  const screen = await render(<ServerGrid columnFilters={productFilter} />)
  await expect.element(row(screen, "o1")).toBeVisible()

  await selectAll(screen).click()
  await screen
    .getByRole("menuitem", { name: "Select all matching rows" })
    .click()
  await expect
    .element(selectAll(screen))
    .toHaveAttribute("aria-checked", "true")
  expect(model(screen)).toEqual({
    kind: "filtered",
    exceptRowIds: [],
    filter: {
      columnFilters: productFilter,
      quickSearch: "",
      advancedFilter: null,
    },
  })

  await row(screen, "o10").getByRole("checkbox").click()
  await expect
    .element(row(screen, "o10"))
    .toHaveAttribute("aria-selected", "false")
  await expect
    .element(selectAll(screen))
    .toHaveAttribute("aria-checked", "mixed")
  expect(model(screen)).toMatchObject({
    kind: "filtered",
    exceptRowIds: ["o10"],
  })

  // rows 51+ of the filtered result are Product 141 onwards
  scrollTo(screen, 60)
  await expect
    .element(row(screen, "o152"))
    .toHaveAttribute("aria-selected", "true")
  expect(model(screen)).toMatchObject({
    kind: "filtered",
    exceptRowIds: ["o10"],
  })
})

test("a cleared row stays cleared when the rows load again after a sort", async () => {
  const screen = await render(<ServerGrid />)
  await expect.element(row(screen, "o1")).toBeVisible()
  await selectAll(screen).click()
  await screen
    .getByRole("menuitem", { name: "Select all matching rows" })
    .click()
  await row(screen, "o2").getByRole("checkbox").click()

  const sortById = screen.getByRole("button", { name: "Id", exact: true })
  await sortById.click()
  await sortById.click()
  await expect
    .element(row(screen, "o1000"))
    .toHaveAttribute("aria-selected", "true")
  scrollTo(screen, 1000)
  await expect
    .element(row(screen, "o2"))
    .toHaveAttribute("aria-selected", "false")
  await expect
    .element(row(screen, "o3"))
    .toHaveAttribute("aria-selected", "true")
  expect(model(screen)).toMatchObject({
    kind: "filtered",
    exceptRowIds: ["o2"],
  })
})

test("changing the filter ends a select-all of matching rows", async () => {
  const screen = await render(<ServerGrid />)
  await expect.element(row(screen, "o1")).toBeVisible()
  await selectAll(screen).click()
  await screen
    .getByRole("menuitem", { name: "Select all matching rows" })
    .click()

  await screen.getByRole("button", { name: "Search" }).click()
  await expect
    .element(row(screen, "o2"))
    .toHaveAttribute("aria-selected", "false")
  await expect
    .element(selectAll(screen))
    .toHaveAttribute("aria-checked", "false")
  expect(model(screen)).toEqual({ kind: "rows", rowIds: [] })
})

test("the select-all menu opens from the focused header and clears the selection", async () => {
  const screen = await render(<ServerGrid />)
  await expect.element(row(screen, "o1")).toBeVisible()
  ;(
    screen
      .getByRole("columnheader", { name: "Select all rows" })
      .element() as HTMLElement
  ).focus()

  await userEvent.keyboard("{Enter}")
  await expect
    .element(screen.getByRole("menuitem", { name: "Select loaded rows" }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{Enter}")
  await expect
    .element(row(screen, "o1"))
    .toHaveAttribute("aria-selected", "true")
  await expect
    .element(screen.getByRole("columnheader", { name: "Select all rows" }))
    .toHaveFocus()

  await userEvent.keyboard("{Enter}")
  await screen.getByRole("menuitem", { name: "Clear selection" }).click()
  await expect
    .element(row(screen, "o1"))
    .toHaveAttribute("aria-selected", "false")
  expect(model(screen)).toEqual({ kind: "rows", rowIds: [] })
})
