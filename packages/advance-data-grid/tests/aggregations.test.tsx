import {
  DataGrid,
  DataGridBody,
  DataGridGrandTotalCell,
  DataGridGrandTotalRow,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  useDataGrid,
  type AggregationFnRegistry,
  type ColumnAggregationState,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  product: string
  units: number
  price: number
}

const sales: Sale[] = [
  { id: "1", region: "North", product: "Lamp", units: 3, price: 10 },
  { id: "2", region: "South", product: "Chair", units: 5, price: 40 },
  { id: "3", region: "North", product: "Chair", units: 2, price: 50 },
  { id: "4", region: "North", product: "Lamp", units: 7, price: 12 },
]

const box = { height: 400, width: 1200 }

type Screen = Awaited<ReturnType<typeof render>>

function cellTexts(screen: Screen, name: string, rowName: RegExp) {
  return screen
    .getByRole("treegrid", { name })
    .getByRole("row", { name: rowName })
    .getByRole("gridcell")
    .elements()
    .map((cell) => cell.textContent)
}

test("Group Rows show sum, average, count, min, max, first and last Aggregations", async () => {
  const columns: DataGridColumnDef<Sale>[] = [
    { accessorKey: "region", header: "Region" },
    { accessorKey: "product", header: "Product" },
    { accessorKey: "units", header: "Units", dataType: "number" },
    {
      id: "average",
      accessorKey: "price",
      header: "Average",
      dataType: "currency",
      aggregationFn: "mean",
    },
    {
      id: "count",
      accessorKey: "price",
      header: "Count",
      dataType: "currency",
      aggregationFn: "count",
    },
    {
      id: "min",
      accessorKey: "price",
      header: "Min",
      dataType: "currency",
      aggregationFn: "min",
    },
    {
      id: "max",
      accessorKey: "price",
      header: "Max",
      dataType: "currency",
      aggregationFn: "max",
    },
    {
      id: "first",
      accessorKey: "product",
      header: "First",
      aggregationFn: "first",
    },
    {
      id: "last",
      accessorKey: "product",
      header: "Last",
      aggregationFn: "last",
    },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      initialState={{ grouping: ["region"] }}
      style={box}
    />
  )

  await expect
    .poll(() => cellTexts(screen, "Sales", /North/))
    .toEqual([
      "North (3)",
      "",
      "12",
      "$24.00",
      "3",
      "$10.00",
      "$50.00",
      "Lamp",
      "Lamp",
    ])
  expect(cellTexts(screen, "Sales", /South/)).toEqual([
    "South (1)",
    "",
    "5",
    "$40.00",
    "1",
    "$40.00",
    "$40.00",
    "Chair",
    "Chair",
  ])
})

const basicColumns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

test("users change a column's Aggregation from its column menu", async () => {
  const received: ColumnAggregationState[] = []
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={basicColumns}
      getRowId={(sale) => sale.id}
      initialState={{ grouping: ["region"] }}
      onColumnAggregationChange={(updater) => {
        received.push(typeof updater === "function" ? updater({}) : updater)
      }}
      style={box}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Sales" })
  await expect
    .poll(() => cellTexts(screen, "Sales", /North/))
    .toEqual(["North (3)", "", "12"])
  const openAggregations = async () => {
    await grid
      .getByRole("columnheader", { name: "Units", exact: true })
      .getByRole("button", { name: "Column menu" })
      .click()
    await page.getByRole("menuitem", { name: "Aggregation" }).click()
  }

  await openAggregations()
  await expect
    .element(page.getByRole("menuitemcheckbox", { name: "Sum" }))
    .toHaveAttribute("aria-checked", "true")
  expect(
    page
      .getByRole("menuitemcheckbox")
      .elements()
      .map((item) => item.textContent)
  ).toEqual(["None", "Sum", "Average", "Count", "Min", "Max", "First", "Last"])
  await page.getByRole("menuitemcheckbox", { name: "Average" }).click()

  expect(received).toEqual([{ units: "mean" }])
})

test("the chosen Aggregation shows on Group Rows, and None clears it", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={basicColumns}
      getRowId={(sale) => sale.id}
      initialState={{ grouping: ["region"] }}
      style={box}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Sales" })
  const choose = async (name: string) => {
    await grid
      .getByRole("columnheader", { name: "Units", exact: true })
      .getByRole("button", { name: "Column menu" })
      .click()
    await page.getByRole("menuitem", { name: "Aggregation" }).click()
    await page.getByRole("menuitemcheckbox", { name }).click()
    // One Escape for each menu. One pressed while a menu is still opening or
    // closing can be lost, so press until none is left
    await expect
      .poll(async () => {
        const open = page.getByRole("menu").elements().length
        if (open > 0) await userEvent.keyboard("{Escape}")
        return open
      })
      .toBe(0)
  }

  await choose("Average")
  await expect
    .poll(() => cellTexts(screen, "Sales", /North/))
    .toEqual(["North (3)", "", "4"])

  await choose("Max")
  await expect
    .poll(() => cellTexts(screen, "Sales", /North/))
    .toEqual(["North (3)", "", "7"])

  await choose("None")
  await expect
    .poll(() => cellTexts(screen, "Sales", /North/))
    .toEqual(["North (3)", "", ""])
})

function rowTexts(grid: ReturnType<Screen["getByRole"]>) {
  return grid
    .getByRole("row")
    .elements()
    .map((row) => [row.getAttribute("aria-rowindex"), row.textContent])
}

test("a grand-total row pinned to the bottom totals every value column over the filtered rows", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={basicColumns}
      getRowId={(sale) => sale.id}
      grandTotalRow="bottom"
      style={box}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })

  await expect
    .poll(() => rowTexts(grid))
    .toEqual([
      ["1", "RegionProductUnits"],
      ["2", "NorthLamp3"],
      ["3", "SouthChair5"],
      ["4", "NorthChair2"],
      ["5", "NorthLamp7"],
      ["6", "Total17"],
    ])
  await expect.element(grid).toHaveAttribute("aria-rowcount", "6")
})

test("the bottom grand-total row stays at the bottom of the viewport while rows scroll", async () => {
  const many = Array.from({ length: 200 }, (_, i) => ({
    ...sales[i % 4]!,
    id: String(i),
  }))
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={many}
      columns={basicColumns}
      getRowId={(sale) => sale.id}
      grandTotalRow="bottom"
      style={box}
    />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  const total = grid.getByRole("row", { name: "Total 850" })
  await expect.element(total).toHaveAttribute("aria-rowindex", "202")
  const element = grid.element() as HTMLElement
  const viewportBottom = () =>
    Math.round(
      element.getBoundingClientRect().top +
        element.clientTop +
        element.clientHeight
    )
  const totalBottom = () =>
    Math.round(total.element().getBoundingClientRect().bottom)

  expect(totalBottom()).toBe(viewportBottom())
  element.scrollTop = 2000
  await expect.poll(totalBottom).toBe(viewportBottom())
})

test("a grand-total row pinned to the top sits under the header, and Group Rows keep their Aggregations", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={basicColumns}
      getRowId={(sale) => sale.id}
      grandTotalRow="top"
      initialState={{ grouping: ["region"] }}
      style={box}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Sales" })

  await expect
    .poll(() => rowTexts(grid))
    .toEqual([
      ["1", "RegionProductUnits"],
      ["2", "Total17"],
      ["3", "North (3)12"],
      ["4", "South (1)5"],
    ])
  const header = grid.getByRole("row").first().element().getBoundingClientRect()
  const total = grid
    .getByRole("row", { name: "Total 17" })
    .element()
    .getBoundingClientRect()
  expect(Math.round(total.top)).toBe(Math.round(header.bottom))
})

test("custom Aggregations registered by name merge subgroup results and can be chosen in the menu", async () => {
  const merged: unknown[][] = []
  const aggregationFns: AggregationFnRegistry = {
    revenue: {
      label: "Revenue",
      dataType: "currency",
      aggregate: ({ rows }) =>
        rows.reduce(
          (total, row) =>
            total + (row.original as Sale).price * (row.original as Sale).units,
          0
        ),
      merge: ({ subRowResults }) => {
        merged.push([...subRowResults])
        return subRowResults.reduce(
          (total: number, value) => total + (value as number),
          0
        )
      },
    },
  }
  const columns: DataGridColumnDef<Sale>[] = [
    { accessorKey: "region", header: "Region" },
    { accessorKey: "product", header: "Product" },
    {
      accessorKey: "price",
      header: "Price",
      dataType: "currency",
      aggregationFn: "revenue",
    },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      aggregationFns={aggregationFns}
      getRowId={(sale) => sale.id}
      grandTotalRow="bottom"
      initialState={{ grouping: ["region", "product"], expanded: true }}
      style={box}
    />
  )
  const grid = screen.getByRole("treegrid", { name: "Sales" })

  await expect
    .poll(() => rowTexts(grid).map(([, text]) => text))
    .toEqual([
      "RegionProductPrice",
      "North (3)$214.00",
      "Lamp (2)$114.00",
      "$10.00",
      "$12.00",
      "Chair (1)$100.00",
      "$50.00",
      "South (1)$200.00",
      "Chair (1)$200.00",
      "$40.00",
      "Total$414.00",
    ])
  expect(merged).toContainEqual([114, 100])

  await grid
    .getByRole("columnheader", { name: "Price", exact: true })
    .getByRole("button", { name: "Column menu" })
    .click()
  await page.getByRole("menuitem", { name: "Aggregation" }).click()
  await expect
    .element(page.getByRole("menuitemcheckbox", { name: "Revenue" }))
    .toHaveAttribute("aria-checked", "true")
  await page.getByRole("menuitemcheckbox", { name: "Max" }).click()
  await expect
    .poll(() =>
      rowTexts(grid)
        .map(([, text]) => text)
        .at(1)
    )
    .toBe("North (3)$50.00")
})

test("built from blocks, the grand-total row takes custom cells and the totals reach the consumer", async () => {
  let units: unknown
  function Host() {
    const grid = useDataGrid({
      data: sales,
      columns: basicColumns,
      getRowId: (sale) => sale.id,
      grandTotalRow: "bottom",
    })
    units = grid.getColumn("units")?.getAggregationValue()
    return (
      <DataGridRoot grid={grid} aria-label="Sales" style={box}>
        <DataGridHeader />
        <DataGridBody
          grandTotalRow={
            <DataGridGrandTotalRow>
              {(column) => (
                <DataGridGrandTotalCell column={column}>
                  {column.id === "region" ? "All regions" : undefined}
                </DataGridGrandTotalCell>
              )}
            </DataGridGrandTotalRow>
          }
        />
      </DataGridRoot>
    )
  }
  const screen = await render(<Host />)
  const grid = screen.getByRole("grid", { name: "Sales" })

  await expect.poll(() => rowTexts(grid).at(-1)).toEqual(["6", "All regions17"])
  expect(units).toBe(17)
})
