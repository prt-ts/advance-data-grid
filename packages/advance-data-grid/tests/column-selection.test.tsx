import "./host-theme.css"

import {
  DataGrid,
  functionalUpdate,
  type CellSelectionState,
  type DataGridColumnDef,
  type DataGridProps,
  type SortingState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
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
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", size: 130 },
  { accessorKey: "units", header: "Units", dataType: "number", size: 130 },
  { accessorKey: "price", header: "Price", dataType: "number", size: 130 },
]

const selected = (grid: Locator) =>
  [
    ...grid
      .element()
      .querySelectorAll('[role="gridcell"][aria-selected="true"]'),
  ].map((cell) => cell.textContent)

const header = (grid: Locator, name: string) =>
  grid.getByRole("columnheader", { name, exact: true })
const label = (grid: Locator, name: string) =>
  header(grid, name).getByText(name, { exact: true })
const cell = (grid: Locator, name: string) =>
  grid.getByRole("gridcell", { name, exact: true })

async function setup(props: Partial<DataGridProps<Sale>> = {}) {
  const sorts: SortingState[] = []
  function Sales() {
    const [cellSelection, setCellSelection] = useState<CellSelectionState>([])
    const [sorting, setSorting] = useState<SortingState>([])
    return (
      <DataGrid
        aria-label="Sales"
        data={sales}
        columns={columns}
        getRowId={(sale) => sale.id}
        state={{ cellSelection, sorting }}
        onCellSelectionChange={setCellSelection}
        onSortingChange={(updater) => {
          const next = functionalUpdate(updater, sorting)
          sorts.push(next)
          setSorting(next)
        }}
        style={{ height: 300, width: 500 }}
        {...props}
      />
    )
  }
  const screen = await render(<Sales />)
  return { grid: screen.getByRole("grid", { name: "Sales" }), sorts }
}

test("Ctrl+Space selects the Focused Cell's column, and Shift+arrows add columns", async () => {
  const { grid } = await setup()
  await cell(grid, "12").click()
  await userEvent.keyboard("{Control>} {/Control}")
  await expect.poll(() => selected(grid)).toEqual(["3", "12", "5"])
  await expect.element(cell(grid, "12")).toHaveFocus()
  await expect
    .element(header(grid, "Units"))
    .toHaveAttribute("aria-selected", "true")

  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}")
  await expect
    .poll(() => selected(grid))
    .toEqual(["3", "10", "12", "20", "5", "30"])
})

test("Ctrl+Space on a header selects its column and moves to the cells", async () => {
  const { grid, sorts } = await setup()
  await cell(grid, "North").click()
  await userEvent.keyboard("{ArrowUp}{ArrowRight}")
  await expect.element(header(grid, "Units")).toHaveFocus()
  await userEvent.keyboard("{Control>} {/Control}")
  await expect.poll(() => selected(grid)).toEqual(["3", "12", "5"])
  await expect.element(cell(grid, "3")).toHaveFocus()
  expect(sorts).toEqual([])
})

test("the column menu selects the column, ready to copy", async () => {
  const { grid } = await setup()
  await cell(grid, "South").click()
  await header(grid, "Units").click({ button: "right" })
  await page.getByRole("menuitem", { name: "Select column" }).click()
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument()
  await expect.poll(() => selected(grid)).toEqual(["3", "12", "5"])
  await expect.element(cell(grid, "12")).toHaveFocus()

  let copied = ""
  document.addEventListener(
    "copy",
    (event) => (copied = event.clipboardData!.getData("text/plain")),
    { once: true }
  )
  await userEvent.keyboard("{ControlOrMeta>}c{/ControlOrMeta}")
  await expect.poll(() => copied).toBe("3\n12\n5")
})

test("a header click sorts unless column selection is turned on", async () => {
  const { grid, sorts } = await setup()
  await header(grid, "Region").getByRole("button", { name: "Region" }).click()
  expect(sorts).toHaveLength(1)
  expect(selected(grid)).toEqual([])
})

test("with enableColumnSelection a header click selects, Shift extends and Ctrl/Cmd toggles", async () => {
  const { grid, sorts } = await setup({ enableColumnSelection: true })
  await label(grid, "Region").click()
  await expect.poll(() => selected(grid)).toEqual(["North", "South", "East"])

  await label(grid, "Price").click({ modifiers: ["ControlOrMeta"] })
  await expect
    .poll(() => selected(grid))
    .toEqual(["North", "10", "South", "20", "East", "30"])
  await label(grid, "Price").click({ modifiers: ["ControlOrMeta"] })
  await expect.poll(() => selected(grid)).toEqual(["North", "South", "East"])

  await label(grid, "Price").click()
  await label(grid, "Region").click()
  await label(grid, "Units").click({ modifiers: ["Shift"] })
  await expect
    .poll(() => selected(grid))
    .toEqual(["North", "3", "South", "12", "East", "5"])
  expect(sorts).toEqual([])
})

test("with enableColumnSelection the header's sort button sorts, and the whole column stays selected", async () => {
  const { grid, sorts } = await setup({ enableColumnSelection: true })
  await label(grid, "Region").click()
  await header(grid, "Region").hover()
  await header(grid, "Region").getByRole("button", { name: "Sort" }).click()
  expect(sorts).toEqual([[{ id: "region", desc: false }]])
  await expect.poll(() => selected(grid)).toEqual(["East", "North", "South"])
})

test("resizing a column doesn't select it", async () => {
  const { grid } = await setup({ enableColumnSelection: true })
  const handle = header(grid, "Region")
    .element()
    .querySelector('[data-slot="data-grid-column-resize-handle"]')!
  await userEvent.dragAndDrop(handle, header(grid, "Region"))
  expect(selected(grid)).toEqual([])
})

test("selecting a selected column again unselects it", async () => {
  const { grid } = await setup({ enableColumnSelection: true })
  await label(grid, "Region").click()
  await label(grid, "Units").click({ modifiers: ["Shift"] })
  // one of several: the click keeps only this one
  await label(grid, "Region").click()
  await expect.poll(() => selected(grid)).toEqual(["North", "South", "East"])
  await label(grid, "Region").click()
  await expect.poll(() => selected(grid)).toEqual([])
  await expect.element(header(grid, "Region")).toHaveFocus()

  await userEvent.keyboard("{Control>} {/Control}")
  await expect.poll(() => selected(grid)).toEqual(["North", "South", "East"])
  await userEvent.keyboard("{Control>} {/Control}")
  await expect.poll(() => selected(grid).length).toBeLessThan(2)

  const choose = async (name: string) => {
    await header(grid, "Units").click({ button: "right" })
    await page.getByRole("menuitem", { name, exact: true }).click()
    await expect.element(page.getByRole("menu")).not.toBeInTheDocument()
  }
  await choose("Select column")
  await expect.poll(() => selected(grid)).toEqual(["3", "12", "5"])
  await choose("Unselect column")
  await expect.poll(() => selected(grid)).toEqual([])
  await expect.element(header(grid, "Units")).toHaveFocus()
})

test("unselecting a column leaves no cell selected, whichever cell had focus", async () => {
  const { grid } = await setup({ enableColumnSelection: true })
  for (const modifiers of [[], ["ControlOrMeta" as const]]) {
    await cell(grid, "East").click()
    await label(grid, "Units").click()
    await expect.poll(() => selected(grid)).toEqual(["3", "12", "5"])
    await label(grid, "Units").click({ modifiers })
    await expect.poll(() => selected(grid)).toEqual([])
    expect(grid.element().querySelector("[role=gridcell]:focus")).toBeNull()
  }
})

test("going down from an unselected header gives the first cell the copy key", async () => {
  const { grid } = await setup({ enableColumnSelection: true })
  await label(grid, "Region").click()
  await label(grid, "Region").click()
  await expect.poll(() => selected(grid)).toEqual([])
  await userEvent.keyboard("{ArrowDown}")
  await expect.element(cell(grid, "North")).toHaveFocus()
  const clipboardData = new DataTransfer()
  document.activeElement!.dispatchEvent(
    new ClipboardEvent("copy", {
      clipboardData,
      bubbles: true,
      cancelable: true,
    })
  )
  expect(clipboardData.getData("text/plain")).toBe("North")
})

test("a column group's header selects its columns, and its toggle still only collapses", async () => {
  const { grid } = await setup({
    enableColumnSelection: true,
    columns: [
      columns[0]!,
      {
        id: "sold",
        header: "Sold",
        collapsible: true,
        columns: [
          columns[1]!,
          { ...columns[2]!, columnGroupShow: "expanded" as const },
        ],
      },
    ],
  })
  await label(grid, "Sold").click()
  await expect
    .poll(() => selected(grid))
    .toEqual(["3", "10", "12", "20", "5", "30"])
  await expect
    .element(header(grid, "Sold"))
    .toHaveAttribute("aria-selected", "true")
  await expect.element(cell(grid, "3")).toHaveFocus()
  await label(grid, "Sold").click()
  await expect.poll(() => selected(grid).length).toBeLessThan(2)

  await userEvent.keyboard("{ArrowUp}{ArrowUp}")
  await expect.element(header(grid, "Sold")).toHaveFocus()
  await userEvent.keyboard("{Control>} {/Control}")
  await expect.poll(() => selected(grid)).toHaveLength(6)

  await label(grid, "Region").click()
  await header(grid, "Sold").getByRole("button").click()
  await expect.element(header(grid, "Price")).not.toBeInTheDocument()
  expect(selected(grid)).toEqual(["North", "South", "East"])
})

test("a header's filter popup keeps the presses and typing inside it", async () => {
  const { grid } = await setup({ enableColumnSelection: true })
  const region = header(grid, "Region")
  await region.getByRole("button", { name: /filter/i }).click()
  const popup = page.getByRole("dialog")
  const input = popup.getByRole("textbox").first()
  await input.click()
  await userEvent.keyboard("nor")
  await expect.element(input).toHaveValue("nor")
  await expect.element(input).toHaveFocus()
  expect(selected(grid)).toEqual([])

  await input.click({ button: "right" })
  await expect.element(popup).toBeVisible()
  expect(page.getByRole("menu").query()).toBeNull()
})
