import {
  DataGrid,
  functionalUpdate,
  type CellSelectionState,
  type DataGridColumnDef,
  type DataGridProps,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  units: number
  price: number
}

const sales: Sale[] = [
  { id: "s1", region: "North", units: 3, price: 10 },
  { id: "s2", region: "South", units: 12, price: 20 },
  { id: "s3", region: "East", units: 5, price: 30 },
  { id: "s4", region: "West", units: 8, price: 40 },
]

const saleColumns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", size: 100 },
  { accessorKey: "units", header: "Units", dataType: "number", size: 100 },
  { accessorKey: "price", header: "Price", dataType: "number", size: 100 },
]

const selectedNames = (grid: Locator) =>
  [...grid.element().querySelectorAll('[role="gridcell"][aria-selected="true"]')].map(
    (cell) => cell.textContent
  )

function SalesGrid({
  initial = [],
  onChange,
  ...props
}: Partial<DataGridProps<Sale>> & {
  initial?: CellSelectionState
  onChange?: (selection: CellSelectionState) => void
}) {
  const [cellSelection, setCellSelection] = useState(initial)
  return (
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={saleColumns}
      getRowId={(sale) => sale.id}
      state={{ cellSelection }}
      onCellSelectionChange={(updater) => {
        setCellSelection((old) => {
          const next = functionalUpdate(updater, old)
          onChange?.(next)
          return next
        })
      }}
      style={{ height: 300, width: 400 }}
      {...props}
    />
  )
}

test("Shift+arrows select a Cell Range from the Focused Cell", async () => {
  const changes: CellSelectionState[] = []
  const screen = await render(
    <SalesGrid onChange={(selection) => changes.push(selection)} />
  )
  const grid = screen.getByRole("grid", { name: "Sales" })
  await grid.getByRole("gridcell", { name: "South" }).click()

  await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}")

  await expect.poll(() => selectedNames(grid)).toEqual(["South", "12", "East", "5"])
  expect(changes.at(-1)).toEqual([
    {
      anchorRowId: "s2",
      anchorColumnId: "region",
      focusRowId: "s3",
      focusColumnId: "units",
    },
  ])
  await expect
    .element(grid.getByRole("gridcell", { name: "South" }))
    .toHaveFocus()

  await userEvent.keyboard("{ArrowDown}")
  await expect.poll(() => selectedNames(grid)).toEqual([])
  await expect
    .element(grid.getByRole("gridcell", { name: "East" }))
    .toHaveFocus()
})
