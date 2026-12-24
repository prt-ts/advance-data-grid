import {
  DataGrid,
  DataGridBody,
  DataGridGroupPanel,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  product: string
  units: number
}

const sales: Sale[] = [
  { id: "1", region: "North", product: "Lamp", units: 3 },
  { id: "2", region: "South", product: "Chair", units: 5 },
  { id: "3", region: "North", product: "Chair", units: 2 },
  { id: "4", region: "North", product: "Lamp", units: 7 },
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "region", header: "Region" },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

const box = { height: 400, width: 600 }

function rowTexts(grid: ReturnType<typeof getGrid>) {
  return grid
    .getByRole("row")
    .elements()
    .map((row) => row.textContent)
}

function getGrid(screen: Awaited<ReturnType<typeof render>>) {
  return screen.getByRole("treegrid", { name: "Sales" })
}

test("Group Rows show the group value and child count and expand to their rows", async () => {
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
  const grid = getGrid(screen)

  await expect
    .poll(() => rowTexts(grid))
    .toEqual(["RegionProductUnits", "North (3)12", "South (1)5"])
  const north = grid.getByRole("row", { name: /North/ })
  await expect.element(north).toHaveAttribute("aria-level", "1")
  await expect.element(north).toHaveAttribute("aria-expanded", "false")

  await north.getByRole("button", { name: "Expand" }).click()

  await expect.element(north).toHaveAttribute("aria-expanded", "true")
  await expect
    .poll(() => rowTexts(grid))
    .toEqual([
      "RegionProductUnits",
      "North (3)12",
      "Lamp3",
      "Chair2",
      "Lamp7",
      "South (1)5",
    ])
  await expect
    .element(grid.getByRole("row", { name: "Chair 2" }))
    .toHaveAttribute("aria-level", "2")
})

async function drag(from: Locator, to: Locator) {
  await userEvent.pointer([{ target: from, keys: "[MouseLeft>]" }])
  await userEvent.pointer([{ target: from, coords: { x: 20, y: 5 } }])
  // a fixed point: the chip dropped on may step aside before the release
  const { left, top } = to.element().getBoundingClientRect()
  const point = {
    target: document.body,
    coords: {
      x: left + 20 - document.body.getBoundingClientRect().left,
      y: top + 10 - document.body.getBoundingClientRect().top,
    },
  }
  await userEvent.pointer([point])
  await userEvent.pointer([{ ...point, keys: "[/MouseLeft]" }])
}

function chipNames(panel: Locator) {
  return panel
    .getByRole("listitem")
    .elements()
    .map((chip) => chip.textContent)
}

test("dragging headers into the Group Panel groups rows; chips reorder and remove groups", async () => {
  const groupings: string[][] = []
  function Host() {
    const [grouping, setGrouping] = useState<string[]>([])
    return (
      <DataGrid
        aria-label="Sales"
        groupPanel
        data={sales}
        columns={columns}
        getRowId={(sale) => sale.id}
        state={{ grouping }}
        onGroupingChange={(updater) =>
          setGrouping((old) => {
            const next = typeof updater === "function" ? updater(old) : updater
            groupings.push(next)
            return next
          })
        }
        style={box}
      />
    )
  }
  const screen = await render(<Host />)
  const panel = screen.getByRole("group", { name: "Row grouping" })
  await expect
    .element(panel)
    .toHaveTextContent("Drag a column header here to group rows")
  const flat = screen.getByRole("grid", { name: "Sales" })

  await drag(flat.getByRole("columnheader", { name: "Region" }), panel)

  const grid = getGrid(screen)
  await expect.poll(() => chipNames(panel)).toEqual(["Region"])
  await expect
    .poll(() => rowTexts(grid))
    .toEqual(["RegionProductUnits", "North (3)12", "South (1)5"])

  await drag(grid.getByRole("columnheader", { name: "Product" }), panel)
  await expect.poll(() => chipNames(panel)).toEqual(["Region", "Product"])

  await drag(
    panel.getByRole("button", { name: "Product", exact: true }),
    panel.getByRole("button", { name: "Region", exact: true })
  )
  await expect.poll(() => chipNames(panel)).toEqual(["Product", "Region"])
  await expect
    .poll(() => rowTexts(grid))
    .toEqual(["ProductRegionUnits", "Lamp (2)10", "Chair (2)7"])

  // dnd-kit swallows clicks for 50 ms after a pointer drop
  await new Promise((resolve) => setTimeout(resolve, 100))
  await panel.getByRole("button", { name: "Remove Product grouping" }).click()
  await expect.poll(() => chipNames(panel)).toEqual(["Region"])
  await expect
    .poll(() => rowTexts(grid))
    .toEqual(["RegionProductUnits", "North (3)12", "South (1)5"])
  expect(groupings).toEqual([
    ["region"],
    ["region", "product"],
    ["product", "region"],
    ["region"],
  ])
})

test("expand all and collapse all open and close every Group Row at every level", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      groupPanel
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      initialState={{ grouping: ["region", "product"] }}
      style={box}
    />
  )
  const grid = getGrid(screen)
  const panel = screen.getByRole("group", { name: "Row grouping" })

  await panel.getByRole("button", { name: "Expand all" }).click()

  await expect
    .poll(() => rowTexts(grid))
    .toEqual([
      "RegionProductUnits",
      "North (3)12",
      "Lamp (2)10",
      "3",
      "7",
      "Chair (1)2",
      "2",
      "South (1)5",
      "Chair (1)5",
      "5",
    ])
  const lamp = grid.getByRole("row", { name: "Collapse Lamp (2) 10" })
  await expect.element(lamp).toHaveAttribute("aria-level", "2")
  await expect.element(lamp).toHaveAttribute("aria-expanded", "true")
  await expect
    .element(grid.getByRole("row", { name: "7" }))
    .toHaveAttribute("aria-level", "3")

  await panel.getByRole("button", { name: "Collapse all" }).click()

  await expect
    .poll(() => rowTexts(grid))
    .toEqual(["RegionProductUnits", "North (3)12", "South (1)5"])
})

test("a header can be dropped on the Group Panel from the keyboard, even when columns can't be reordered", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      groupPanel
      enableColumnReordering={false}
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      style={box}
    />
  )
  const region = screen
    .getByRole("grid", { name: "Sales" })
    .getByRole("columnheader", { name: "Region" })

  ;(region.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")

  const panel = screen.getByRole("group", { name: "Row grouping" })
  await expect.poll(() => chipNames(panel)).toEqual(["Region"])
  await expect
    .poll(() => rowTexts(getGrid(screen)))
    .toEqual(["RegionProductUnits", "North (3)12", "South (1)5"])
  await expect
    .poll(() =>
      [...document.querySelectorAll("[role=status]")].map((s) => s.textContent)
    )
    .toContain("Rows grouped by Region, position 1 of 1.")
})

test("grouping set from code drives the grid, built from blocks", async () => {
  function Host() {
    const grid = useDataGrid({
      data: sales,
      columns,
      getRowId: (sale) => sale.id,
    })
    return (
      <>
        <button onClick={() => grid.groupByColumn("product")}>
          Group by product
        </button>
        <DataGridRoot
          grid={grid}
          aria-label="Sales"
          style={box}
          toolbar={<DataGridGroupPanel />}
        >
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<Host />)

  await screen.getByRole("button", { name: "Group by product" }).click()

  await expect
    .poll(() => rowTexts(getGrid(screen)))
    .toEqual(["ProductRegionUnits", "Lamp (2)10", "Chair (2)7"])
  await expect
    .poll(() => chipNames(screen.getByRole("group", { name: "Row grouping" })))
    .toEqual(["Product"])
})

test("the headless grid groups, moves groups and counts the rows in each group", async () => {
  const { result, act } = await renderHook(() =>
    useDataGrid({ data: sales, columns, getRowId: (sale) => sale.id })
  )
  expect(result.current.getIsRowGrouping()).toBe(false)

  act(() => result.current.groupByColumn("product"))
  act(() => result.current.groupByColumn("region", 0))

  expect(result.current.atoms.grouping.get()).toEqual(["region", "product"])
  expect(result.current.getIsRowGrouping()).toBe(true)
  const [north, south] = result.current.getRowModel().rows
  expect([north?.groupingValue, north?.getGroupChildCount()]).toEqual([
    "North",
    3,
  ])
  expect(north?.subRows.map((row) => row.getGroupChildCount())).toEqual([2, 1])
  expect(south?.getGroupChildCount()).toBe(1)
  expect(result.current.getColumn("region")?.getIsGrouped()).toBe(true)
})
