import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  functionalUpdate,
  type ColumnVisibilityState,
  useDataGrid,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sales {
  id: string
  region: string
  jan: number
  feb: number
  mar: number
  apr: number
}

const sales: Sales[] = [
  { id: "n", region: "North", jan: 1, feb: 2, mar: 3, apr: 4 },
  { id: "s", region: "South", jan: 5, feb: 6, mar: 7, apr: 8 },
]

const columns: DataGridColumnDef<Sales>[] = [
  { accessorKey: "region", header: "Region" },
  {
    id: "year",
    header: "2026",
    columns: [
      {
        id: "q1",
        header: "Q1",
        columns: [
          { accessorKey: "jan", header: "Jan" },
          { accessorKey: "feb", header: "Feb" },
          { accessorKey: "mar", header: "Mar" },
        ],
      },
      {
        id: "q2",
        header: "Q2",
        columns: [{ accessorKey: "apr", header: "Apr" }],
      },
    ],
  },
]

async function renderSales(
  props: Partial<React.ComponentProps<typeof DataGrid<Sales>>> = {}
) {
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      data={sales}
      columns={columns}
      getRowId={(row) => row.id}
      style={{ height: 400, width: 400 }}
      defaultColumn={{ size: 70 }}
      {...props}
    />
  )
  return { screen, grid: screen.getByRole("grid", { name: "Sales" }) }
}

function headerRow(grid: Locator, rowIndex: number) {
  return grid
    .getByRole("row")
    .elements()
    .find((row) => row.getAttribute("aria-rowindex") === String(rowIndex))
}

function headersIn(row: Element | undefined) {
  return [...(row?.querySelectorAll("[role=columnheader]") ?? [])].map(
    (header) => ({
      name: header.textContent,
      colindex: header.getAttribute("aria-colindex"),
      colspan: header.getAttribute("aria-colspan"),
    })
  )
}

test("nested column definitions draw one header level per depth with spans", async () => {
  const { grid } = await renderSales()

  await expect.element(grid).toHaveAttribute("aria-rowcount", "5")
  expect(headersIn(headerRow(grid, 1))).toEqual([
    { name: "2026", colindex: "2", colspan: "4" },
  ])
  expect(headersIn(headerRow(grid, 2))).toEqual([
    { name: "Q1", colindex: "2", colspan: "3" },
    { name: "Q2", colindex: "5", colspan: "1" },
  ])
  expect(headersIn(headerRow(grid, 3)).map((header) => header.name)).toEqual([
    "Region",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
  ])
  await expect
    .element(grid.getByRole("row", { name: /North/ }))
    .toHaveAttribute("aria-rowindex", "4")

  const year = grid.getByRole("columnheader", { name: "2026" }).element()
  const q1 = grid.getByRole("columnheader", { name: "Q1" }).element()
  const jan = grid.getByRole("columnheader", { name: "Jan" }).element()
  const mar = grid.getByRole("columnheader", { name: "Mar" }).element()
  const apr = grid.getByRole("columnheader", { name: "Apr" }).element()
  expect(q1.getBoundingClientRect().left).toBe(jan.getBoundingClientRect().left)
  expect(q1.getBoundingClientRect().right).toBe(
    mar.getBoundingClientRect().right
  )
  expect(year.getBoundingClientRect().right).toBe(
    apr.getBoundingClientRect().right
  )

  // A shallow column's header fills the levels above it.
  const region = grid.getByRole("columnheader", { name: "Region" }).element()
  expect(region.getBoundingClientRect().top).toBe(
    year.getBoundingClientRect().top
  )
  expect(region.getBoundingClientRect().bottom).toBe(
    jan.getBoundingClientRect().bottom
  )
})

type Wide = Record<string, number> & { id: string }

const wideColumns: DataGridColumnDef<Wide>[] = Array.from(
  { length: 10 },
  (_, g) => ({
    id: `g${g + 1}`,
    header: `Group ${g + 1}`,
    columns: Array.from({ length: 10 }, (_, c) => {
      const n = g * 10 + c + 1
      return { accessorKey: `c${n}`, header: `C${n}`, size: 100 }
    }),
  })
)
const wideRows: Wide[] = Array.from({ length: 20 }, (_, r) => {
  const row: Wide = { id: `r${r}` } as Wide
  for (let n = 1; n <= 100; n++) row[`c${n}`] = r * n
  return row
})

async function renderWide(
  props: Partial<React.ComponentProps<typeof DataGrid<Wide>>> = {}
) {
  const screen = await render(
    <DataGrid
      aria-label="Wide"
      data={wideRows}
      columns={wideColumns}
      getRowId={(row) => row.id}
      style={{ height: 400, width: 800 }}
      {...props}
    />
  )
  return screen.getByRole("grid", { name: "Wide" })
}

const rect = (locator: Locator) => locator.element().getBoundingClientRect()

test("group headers follow the column window while scrolling sideways", async () => {
  const grid = await renderWide()

  await expect
    .element(grid.getByRole("columnheader", { name: "Group 1" }))
    .toBeVisible()
  expect(grid.getByRole("columnheader", { name: "Group 5" }).query()).toBeNull()

  grid.element().scrollLeft = 4500
  const group5 = grid.getByRole("columnheader", { name: "Group 5" })
  await expect.element(group5).toHaveAttribute("aria-colindex", "41")
  await expect.element(group5).toHaveAttribute("aria-colspan", "10")
  expect(rect(group5).right).toBe(
    rect(grid.getByRole("columnheader", { name: "C50", exact: true })).right
  )
  const group6 = grid.getByRole("columnheader", { name: "Group 6" })
  expect(rect(group6).left).toBe(
    rect(grid.getByRole("columnheader", { name: "C51", exact: true })).left
  )
  expect(grid.getByRole("columnheader", { name: "Group 1" }).query()).toBeNull()
})

test("a pinned Column Group stays at the edge with its columns", async () => {
  const grid = await renderWide({
    initialState: {
      columnPinning: {
        start: ["c1", "c2"],
        end: ["c100"],
      },
    },
  })
  grid.element().scrollLeft = 4500

  const groups = () =>
    grid
      .getByRole("columnheader", { name: "Group 1" })
      .elements()
      .map((header) => ({
        pinned: header.getAttribute("data-pinned"),
        colindex: header.getAttribute("aria-colindex"),
        colspan: header.getAttribute("aria-colspan"),
      }))
  await expect
    .poll(groups)
    .toEqual([{ pinned: "start", colindex: "1", colspan: "2" }])
  const pinnedGroup = grid.getByRole("columnheader", { name: "Group 1" })
  expect(rect(pinnedGroup).left).toBe(
    rect(grid).left + grid.element().clientLeft
  )
  expect(rect(pinnedGroup).right).toBe(
    rect(grid.getByRole("columnheader", { name: "C2", exact: true })).right
  )
  const endGroup = grid
    .getByRole("columnheader", { name: "Group 10" })
    .elements()
    .find((header) => header.getAttribute("data-pinned") === "end")
  expect(endGroup?.getAttribute("aria-colindex")).toBe("100")
  expect(endGroup?.getBoundingClientRect().right).toBe(
    rect(grid.getByRole("columnheader", { name: "C100", exact: true })).right
  )
})

function leafHeaderNames(grid: Locator) {
  const headerRows = grid
    .getByRole("row")
    .elements()
    .filter((row) => row.querySelector("[role=columnheader]"))
  return headersIn(headerRows.at(-1)).map((header) => header.name)
}

const quarterColumns: DataGridColumnDef<Sales>[] = [
  { accessorKey: "region", header: "Region" },
  {
    id: "q1",
    header: "Q1",
    collapsible: true,
    columns: [
      { accessorKey: "jan", header: "Jan", columnGroupShow: "expanded" },
      { accessorKey: "feb", header: "Feb", columnGroupShow: "expanded" },
      { accessorKey: "mar", header: "Mar", columnGroupShow: "expanded" },
      {
        id: "q1Total",
        header: "Q1 total",
        accessorFn: (row) => row.jan + row.feb + row.mar,
        columnGroupShow: "collapsed",
      },
    ],
  },
  {
    id: "q2",
    header: "Q2",
    columns: [{ accessorKey: "apr", header: "Apr" }],
  },
]

test("a collapsible Column Group toggles between its columns and its summary column", async () => {
  const visibilityChanges: Record<string, boolean>[] = []
  function Host() {
    const [columnVisibility, setColumnVisibility] =
      useState<ColumnVisibilityState>({
        q1Total: false,
      })
    return (
      <DataGrid
        aria-label="Sales"
        data={sales}
        columns={quarterColumns}
        getRowId={(row) => row.id}
        style={{ height: 400, width: 400 }}
        defaultColumn={{ size: 70 }}
        // unstyled 70px headers have no room for the filter and ⋮ buttons
        enableColumnFilters={false}
        columnMenuTrigger="none"
        state={{ columnVisibility }}
        onColumnVisibilityChange={(updater) =>
          setColumnVisibility((old) => {
            const next = functionalUpdate(updater, old)
            visibilityChanges.push(next)
            return next
          })
        }
      />
    )
  }
  const screen = await render(<Host />)
  const grid = screen.getByRole("grid", { name: "Sales" })

  expect(leafHeaderNames(grid)).toEqual(["Region", "Jan", "Feb", "Mar", "Apr"])
  const q1 = grid.getByRole("columnheader", { name: "Q1" })
  await expect.element(q1).toHaveAttribute("aria-colspan", "3")
  const collapse = q1.getByRole("button", { name: "Collapse Q1" })
  await expect.element(collapse).toHaveAttribute("aria-expanded", "true")
  expect(grid.getByRole("button", { name: /Q2/ }).query()).toBeNull()

  await collapse.click()

  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Q1 total", "Apr"])
  await expect.element(q1).toHaveAttribute("aria-colspan", "1")
  await expect
    .element(grid.getByRole("row", { name: /North/ }))
    .toHaveTextContent("North64")
  const expand = q1.getByRole("button", { name: "Expand Q1" })
  await expect.element(expand).toHaveAttribute("aria-expanded", "false")
  expect(visibilityChanges).toEqual([
    { q1Total: true, jan: false, feb: false, mar: false },
  ])

  await expand.click()
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Jan", "Feb", "Mar", "Apr"])
})

test("a Column Group can start collapsed and be toggled through code; without summary columns it keeps its first column", async () => {
  function CodeDriven() {
    const grid = useDataGrid({
      data: sales,
      columns: [
        { accessorKey: "region", header: "Region" },
        {
          id: "q1",
          header: "Q1",
          collapsible: true,
          initiallyCollapsed: true,
          columns: [
            { accessorKey: "jan", header: "Jan" },
            { accessorKey: "feb", header: "Feb" },
            { accessorKey: "mar", header: "Mar" },
          ],
        },
      ],
      getRowId: (row) => row.id,
    })
    const q1 = grid.getColumn("q1")
    return (
      <>
        <button onClick={() => q1?.toggleGroupCollapsed()}>
          {q1?.getIsGroupCollapsed() ? "Show months" : "Hide months"}
        </button>
        <DataGridRoot grid={grid} aria-label="Sales" style={{ height: 300 }}>
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<CodeDriven />)
  const grid = screen.getByRole("grid", { name: "Sales" })

  await expect.poll(() => leafHeaderNames(grid)).toEqual(["Region", "Jan"])
  await screen.getByRole("button", { name: "Show months" }).click()
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Jan", "Feb", "Mar"])
  await screen.getByRole("button", { name: "Hide months" }).click()
  await expect.poll(() => leafHeaderNames(grid)).toEqual(["Region", "Jan"])
})

async function moveWithKeyboard(header: Locator, arrow: string) {
  ;(header.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard(`{${arrow}}`)
  await userEvent.keyboard("{ }")
}

test("a column moves within its Column Group but can't leave it", async () => {
  const { grid } = await renderSales()

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Jan" }),
    "ArrowRight"
  )
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Feb", "Jan", "Mar", "Apr"])

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Mar" }),
    "ArrowRight"
  )
  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Feb" }),
    "ArrowLeft"
  )
  expect(leafHeaderNames(grid)).toEqual(["Region", "Feb", "Jan", "Mar", "Apr"])
  expect(headersIn(headerRow(grid, 2)).map((header) => header.name)).toEqual([
    "Q1",
    "Q2",
  ])
})

test("dragging a Column Group header moves all its columns together", async () => {
  const { grid } = await renderSales()

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "Q2" }),
    "ArrowLeft"
  )
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Apr", "Jan", "Feb", "Mar"])
  expect(headersIn(headerRow(grid, 2))).toEqual([
    { name: "Q2", colindex: "2", colspan: "1" },
    { name: "Q1", colindex: "3", colspan: "3" },
  ])

  await moveWithKeyboard(
    grid.getByRole("columnheader", { name: "2026" }),
    "ArrowLeft"
  )
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Apr", "Jan", "Feb", "Mar", "Region"])
})

test("moving a column into a Column Group through code places it beside the group", async () => {
  function CodeDriven() {
    const grid = useDataGrid({
      data: sales,
      columns,
      getRowId: (row) => row.id,
    })
    return (
      <>
        <button onClick={() => grid.moveColumn("region", 2)}>Region in</button>
        <button onClick={() => grid.moveColumn("mar", 4)}>Mar out</button>
        <button onClick={() => grid.moveColumn("q2", 1)}>Q2 first</button>
        <DataGridRoot grid={grid} aria-label="Sales" style={{ height: 300 }}>
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<CodeDriven />)
  const grid = screen.getByRole("grid", { name: "Sales" })

  await screen.getByRole("button", { name: "Region in" }).click()
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Jan", "Feb", "Mar", "Apr", "Region"])
  await screen.getByRole("button", { name: "Mar out" }).click()
  expect(leafHeaderNames(grid)).toEqual(["Jan", "Feb", "Mar", "Apr", "Region"])
  await screen.getByRole("button", { name: "Q2 first" }).click()
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Apr", "Jan", "Feb", "Mar", "Region"])
})

function shownLeafHeaders(grid: Locator) {
  return grid
    .getByRole("columnheader")
    .elements()
    .filter((header) => header.hasAttribute("data-column-id"))
    .map((header) => ({
      left: Math.round(header.getBoundingClientRect().left),
      name: header.textContent,
    }))
    .sort((a, b) => a.left - b.left)
    .map((header) => header.name)
}

test("dragging a column over another Column Group marks the whole group as the drop place", async () => {
  const { grid } = await renderSales()
  const q2 = grid.getByRole("columnheader", { name: "Q2" })
  const q1 = grid.getByRole("columnheader", { name: "Q1" })
  const jan = grid.getByRole("columnheader", { name: "Jan" })
  // Jan steps aside mid-drag; the drop happens where it was
  const gridRect = grid.element().getBoundingClientRect()
  const janRect = jan.element().getBoundingClientRect()
  const dropPoint = {
    x: janRect.left + 5 - gridRect.left,
    y: janRect.top + 5 - gridRect.top,
  }

  await userEvent.pointer([{ target: q2, keys: "[MouseLeft>]" }])
  await userEvent.pointer([
    { target: grid.getByRole("columnheader", { name: "Mar" }) },
  ])
  await userEvent.pointer([{ target: grid, coords: dropPoint }])

  await expect.element(q1).toHaveAttribute("data-drop-position", "before")
  await expect.element(jan).not.toHaveAttribute("data-drop-position")
  // Q2 already shows in front of Q1, its leaves and their cells with it
  await expect
    .poll(() => shownLeafHeaders(grid))
    .toEqual(["Region", "Apr", "Jan", "Feb", "Mar"])

  await userEvent.pointer([
    { target: grid, coords: dropPoint, keys: "[/MouseLeft]" },
  ])
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Apr", "Jan", "Feb", "Mar"])
})

test("group headers join the headers' roving focus: arrows move between levels and Enter collapses", async () => {
  const { grid } = await renderSales()
  const header = (name: string) =>
    grid.getByRole("columnheader", { name, exact: true })
  const focusables = () =>
    [
      grid.element(),
      ...grid.element().querySelectorAll("[tabindex], button, input"),
    ].filter((element) => (element as HTMLElement).tabIndex >= 0)
  await grid.getByRole("gridcell", { name: "1", exact: true }).click()
  expect(focusables()).toEqual([
    grid.getByRole("gridcell", { name: "1", exact: true }).element(),
  ])

  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("Jan")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("Q1")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(header("Q2")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("2026")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}")
  await expect.element(header("2026")).toHaveFocus()
  // Region spans every header row, so moving left from 2026 lands on it.
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(header("Region")).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}{ArrowUp}")
  await expect.element(header("Q1")).toHaveFocus()
  await userEvent.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}")
  await expect.element(header("Jan")).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(grid.getByRole("gridcell", { name: "1", exact: true }))
    .toHaveFocus()
})

test("Enter on a focused collapsible group header collapses and expands it", async () => {
  const { grid } = await renderSales({ columns: quarterColumns })
  const q1 = grid.getByRole("columnheader", { name: "Q1", exact: true })
  await expect
    .element(q1.getByRole("button", { name: "Collapse Q1" }))
    .toHaveAttribute("tabindex", "-1")
  await expect.element(q1).toHaveAttribute("tabindex", "-1")
  await grid.getByRole("gridcell", { name: "1", exact: true }).click()

  await userEvent.keyboard("{ArrowUp}{ArrowUp}")
  await expect.element(q1).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Q1 total", "Apr"])
  await expect.element(q1).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(grid.getByRole("columnheader", { name: "Q1 total" }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowUp}{Enter}")
  await expect
    .poll(() => leafHeaderNames(grid))
    .toEqual(["Region", "Jan", "Feb", "Mar", "Apr"])
})
