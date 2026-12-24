import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  functionalUpdate,
  type ColumnAggregationState,
  type GroupingState,
  type PivotState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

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
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

beforeEach(async () => {
  await page.viewport(1200, 700)
})

function headerTexts(rowIndex: number) {
  const grid =
    page.getByRole("treegrid", { name: "Sales" }).query() ??
    page.getByRole("grid", { name: "Sales" }).element()
  return Array.from(grid.querySelectorAll("[role=columnheader]"))
    .filter(
      (header) =>
        header.closest("[role=row]")?.getAttribute("aria-rowindex") ===
          String(rowIndex) && header.getAttribute("aria-hidden") !== "true"
    )
    .map((header) => header.textContent)
}

function areaNames(area: string) {
  const list = page.getByRole("list", { name: area }).element()
  return Array.from(
    list.querySelectorAll("[data-slot=data-grid-pivot-panel-chip]"),
    (chip) => chip.getAttribute("data-column-id")
  )
}

interface Received {
  grouping: GroupingState[]
  pivot: PivotState[]
  aggregation: ColumnAggregationState[]
}

function Sales({ received }: { received: Received }) {
  const [grouping, setGrouping] = useState<GroupingState>([])
  const [pivot, setPivot] = useState<PivotState>({
    enabled: false,
    columns: [],
    values: [],
  })
  const [columnAggregation, setColumnAggregation] =
    useState<ColumnAggregationState>({})
  return (
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(sale) => sale.id}
      state={{ grouping, pivot, columnAggregation }}
      onGroupingChange={(updater) => {
        const next = functionalUpdate(updater, grouping)
        received.grouping.push(next)
        setGrouping(next)
      }}
      onPivotChange={(updater) => {
        const next = functionalUpdate(updater, pivot)
        received.pivot.push(next)
        setPivot(next)
      }}
      onColumnAggregationChange={(updater) => {
        const next = functionalUpdate(updater, columnAggregation)
        received.aggregation.push(next)
        setColumnAggregation(next)
      }}
      sidePanel={{ panels: ["pivot"], defaultOpenPanel: "pivot" }}
      style={{ height: 650 }}
    />
  )
}

test("a pivot is built from the keyboard and the Aggregation chosen per value column", async () => {
  const received: Received = { grouping: [], pivot: [], aggregation: [] }
  await render(<Sales received={received} />)
  const panel = page.getByRole("region", { name: "Pivot" })
  await expect.element(panel).toBeVisible()

  panel.getByRole("checkbox", { name: "Pivot Mode" }).element().focus()
  await userEvent.keyboard("{ }")
  panel.getByRole("button", { name: "Group rows by Region" }).element().focus()
  await userEvent.keyboard("{Enter}")
  panel.getByRole("button", { name: "Pivot by Product" }).element().focus()
  await userEvent.keyboard("{Enter}")
  panel.getByRole("button", { name: "Add Units to values" }).element().focus()
  await userEvent.keyboard("{Enter}")

  await expect.poll(() => headerTexts(1)).toEqual(["Chair", "Lamp", "Total"])
  expect(headerTexts(2)).toEqual([
    "Region",
    "Sum of Units",
    "Sum of Units",
    "Sum of Units",
  ])
  expect(received.grouping.at(-1)).toEqual(["region"])
  expect(received.pivot.at(-1)).toEqual({
    enabled: true,
    columns: ["product"],
    values: ["units"],
  })
  await expect
    .element(panel.getByRole("button", { name: "Group rows by Region" }))
    .toHaveAttribute("aria-pressed", "true")
  expect(areaNames("Row groups")).toEqual(["region"])
  expect(areaNames("Column labels")).toEqual(["product"])
  expect(areaNames("Values")).toEqual(["units"])

  await userEvent.selectOptions(
    panel.getByRole("combobox", { name: "Aggregation for Units" }),
    "max"
  )
  await expect
    .poll(() => headerTexts(2))
    .toEqual(["Region", "Max of Units", "Max of Units", "Max of Units"])
  expect(received.aggregation.at(-1)).toEqual({ units: "max" })

  panel
    .getByRole("button", { name: "Remove Product from Column labels" })
    .element()
    .focus()
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => headerTexts(1)).toEqual(["Region", "Max of Units"])
  expect(received.pivot.at(-1)?.columns).toEqual([])
})

test("row groups reorder from the keyboard", async () => {
  const received: Received = { grouping: [], pivot: [], aggregation: [] }
  await render(<Sales received={received} />)
  const panel = page.getByRole("region", { name: "Pivot" })
  await panel.getByRole("button", { name: "Group rows by Region" }).click()
  await panel.getByRole("button", { name: "Group rows by Product" }).click()
  expect(areaNames("Row groups")).toEqual(["region", "product"])

  panel
    .getByRole("button", { name: "Move Product in Row groups" })
    .element()
    .focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")
  await expect
    .poll(() => areaNames("Row groups"))
    .toEqual(["product", "region"])
  expect(received.grouping.at(-1)).toEqual(["product", "region"])
})

// Aims near the bottom of the target list (past its chips), relative to the still panel.
async function drag(
  handle: ReturnType<typeof page.getByRole>,
  target: ReturnType<typeof page.getByRole>
) {
  const region = page.getByRole("region", { name: "Pivot" })
  const panelBox = region.element().getBoundingClientRect()
  const to = target.element().getBoundingClientRect()
  const at = (y: number) => ({
    target: region,
    coords: { x: to.left + to.width / 2 - panelBox.left, y: y - panelBox.top },
  })
  await userEvent.pointer([{ target: handle, keys: "[MouseLeft>]" }])
  await userEvent.pointer([at(to.top + 4)])
  await userEvent.pointer([at(to.bottom - 4)])
  await userEvent.pointer([{ ...at(to.bottom - 4), keys: "[/MouseLeft]" }])
}

test("columns are dragged into the row groups, column labels and values areas, and between them", async () => {
  const received: Received = { grouping: [], pivot: [], aggregation: [] }
  await render(<Sales received={received} />)
  const panel = page.getByRole("region", { name: "Pivot" })
  await panel.getByRole("checkbox", { name: "Pivot Mode" }).click()

  await drag(
    panel.getByRole("button", { name: "Drag Region" }),
    panel.getByRole("list", { name: "Row groups" })
  )
  await expect.poll(() => areaNames("Row groups")).toEqual(["region"])
  await drag(
    panel.getByRole("button", { name: "Drag Units" }),
    panel.getByRole("list", { name: "Values" })
  )
  await expect.poll(() => areaNames("Values")).toEqual(["units"])
  await drag(
    panel.getByRole("button", { name: "Drag Product" }),
    panel.getByRole("list", { name: "Row groups" })
  )
  await expect
    .poll(() => areaNames("Row groups"))
    .toEqual(["region", "product"])

  // A chip moves from one area to another.
  await drag(
    panel.getByRole("button", { name: "Move Product in Row groups" }),
    panel.getByRole("list", { name: "Column labels" })
  )
  await expect.poll(() => areaNames("Column labels")).toEqual(["product"])
  expect(areaNames("Row groups")).toEqual(["region"])
  expect(received.grouping.at(-1)).toEqual(["region"])
  expect(received.pivot.at(-1)).toEqual({
    enabled: true,
    columns: ["product"],
    values: ["units"],
  })
  await expect.poll(() => headerTexts(1)).toEqual(["Chair", "Lamp", "Total"])
})
