import {
  DataGrid,
  Sparkline,
  sparklineCell,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  defaultDataGridText,
  useDataGrid,
  type DataGridText,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

import "./host-theme.css"

interface Order {
  id: number
  region: string
  amount: number
  paid: boolean
}

const orders: Order[] = [
  { id: 1, region: "North", amount: 30, paid: true },
  { id: 2, region: "South", amount: 10, paid: false },
  { id: 3, region: "North", amount: 20, paid: true },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "amount", header: "Amount", dataType: "number" },
  { accessorKey: "paid", header: "Paid", dataType: "boolean" },
]

const german: Partial<DataGridText> = {
  booleanTrue: "Ja",
  booleanFalse: "Nein",
  sortOrder: ({ index, count }) => `Sortierung ${index} von ${count}`,
}

test("built-in text comes from the text table and can be replaced", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      text={german}
      initialState={{
        sorting: [
          { id: "region", desc: false },
          { id: "amount", desc: false },
        ],
      }}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect
    .element(grid.getByRole("gridcell", { name: "Ja" }).first())
    .toBeVisible()
  await expect
    .element(grid.getByRole("gridcell", { name: "Nein" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("columnheader", { name: "Region" }))
    .toHaveAccessibleDescription("Sortierung 1 von 2")
  await expect
    .element(grid.getByRole("columnheader", { name: "Amount" }))
    .toHaveAccessibleDescription("Sortierung 2 von 2")
})

test("keys left out of a partial text table keep the English default", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      text={{ booleanTrue: "Ja" }}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Ja" }).first())
    .toBeVisible()
  await expect
    .element(grid.getByRole("gridcell", { name: "No", exact: true }))
    .toBeVisible()
})

test("the headless grid hands the consumer the merged text table", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({ data: orders, columns, text: german })
  )
  const text = result.current.getText()
  expect(text.booleanTrue).toBe("Ja")
  expect(text.sortOrder({ index: 1, count: 3 })).toBe("Sortierung 1 von 3")

  const { result: english } = await renderHook(() =>
    useDataGrid({ data: orders, columns })
  )
  expect(english.current.getText()).toBe(defaultDataGridText)
  expect(english.current.getText().sortOrder({ index: 2, count: 3 })).toBe(
    "Sort order 2 of 3"
  )
})

interface Coordinate {
  index: number
}

const wideColumns: DataGridColumnDef<Coordinate>[] = Array.from(
  { length: 100 },
  (_, column) => ({
    id: `c${column + 1}`,
    header: `Column ${column + 1}`,
    size: 100,
    accessorFn: (row: Coordinate) => `R${row.index + 1}C${column + 1}`,
  })
)

const wideRows: Coordinate[] = Array.from({ length: 1000 }, (_, index) => ({
  index,
}))

function innerEdges(scroller: HTMLElement) {
  const left = scroller.getBoundingClientRect().left + scroller.clientLeft
  return {
    left: Math.round(left),
    right: Math.round(left + scroller.clientWidth),
  }
}

const left = (element: Element) =>
  Math.round(element.getBoundingClientRect().left)
const right = (element: Element) =>
  Math.round(element.getBoundingClientRect().right)

test("a right-to-left grid lays columns out from the right and scrolls them leftwards", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Wide"
      direction="rtl"
      data={wideRows}
      columns={wideColumns}
      style={{ height: 400, width: 800 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Wide" })
  const scroller = grid.element() as HTMLElement
  const inner = innerEdges(scroller)
  await expect.element(grid).toHaveAttribute("dir", "rtl")

  const first = grid.getByRole("columnheader", {
    name: "Column 1",
    exact: true,
  })
  const second = grid.getByRole("columnheader", {
    name: "Column 2",
    exact: true,
  })
  await expect.element(first).toBeVisible()
  expect(right(first.element())).toBe(inner.right)
  expect(right(second.element())).toBe(inner.right - 100)
  expect(right(grid.getByRole("gridcell", { name: "R1C1" }).element())).toBe(
    inner.right
  )

  scroller.scrollLeft = -5000
  scroller.scrollTop = 3000
  const far = grid.getByRole("gridcell", { name: "R85C55", exact: true })
  await expect.element(far).toBeInViewport()
  expect(
    grid.getByRole("gridcell", { name: "R85C2", exact: true }).query()
  ).toBeNull()
})

// shadcn draws the divider as a shadow, Fluent UI as a border
function dividerSide(cell: Element) {
  const { boxShadow, borderLeftWidth, borderRightWidth } =
    getComputedStyle(cell)
  if (borderLeftWidth === "1px" || / 1px 0px 0px 0px inset$/.test(boxShadow))
    return "left"
  if (borderRightWidth === "1px" || / -1px 0px 0px 0px inset$/.test(boxShadow))
    return "right"
  return undefined
}

test("in a right-to-left grid, start-pinned columns stick to the right and end-pinned to the left", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Pinned"
      direction="rtl"
      data={wideRows}
      columns={wideColumns}
      initialState={{ columnPinning: { start: ["c1"], end: ["c100"] } }}
      style={{ height: 400, width: 800 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Pinned" })
  const scroller = grid.element() as HTMLElement
  const inner = innerEdges(scroller)
  await expect
    .element(grid.getByRole("columnheader", { name: "Column 100" }))
    .toBeVisible()

  scroller.scrollLeft = -5000
  scroller.scrollTop = 3000
  await expect
    .element(grid.getByRole("gridcell", { name: "R85C55", exact: true }))
    .toBeInViewport()

  const startCell = grid.getByRole("gridcell", { name: "R85C1", exact: true })
  const endCell = grid.getByRole("gridcell", { name: "R85C100" })
  expect(right(startCell.element())).toBe(inner.right)
  expect(left(endCell.element())).toBe(inner.left)
  // The divider sits on the pinned area's inner (left) side.
  expect(dividerSide(startCell.element())).toBe("left")
  expect(dividerSide(endCell.element())).toBe("right")
})

test("the headless grid reports its direction to the consumer", async () => {
  const { result: rtl } = await renderHook(() =>
    useDataGrid({ data: orders, columns, direction: "rtl" })
  )
  expect(rtl.current.getDirection()).toBe("rtl")
  const { result: ltr } = await renderHook(() =>
    useDataGrid({ data: orders, columns })
  )
  expect(ltr.current.getDirection()).toBe("ltr")
})

const germanTrend: Partial<DataGridText> = {
  sparklineSummary: ({ count, first, last, low, high }) =>
    `Verlauf aus ${count} Werten von ${first} bis ${last}, Tief ${low}, Hoch ${high}`,
  sparklineEmpty: "Keine Werte",
}

test("sparkline summaries come from the text table", async () => {
  const screen = await render(
    <>
      <DataGrid
        aria-label="Trends"
        locale="de-DE"
        text={germanTrend}
        data={[{ id: 1, trend: [1.5, 4, 2] }]}
        columns={[
          {
            accessorKey: "trend",
            header: "Trend",
            dataType: "sparkline",
            cell: sparklineCell(),
          },
        ]}
        style={{ height: 200, width: 400 }}
      />
      <Sparkline values={[]} text={germanTrend} />
    </>
  )
  await expect
    .element(
      screen.getByRole("img", {
        name: "Verlauf aus 3 Werten von 1,5 bis 2, Tief 1,5, Hoch 4",
      })
    )
    .toBeVisible()
  await expect
    .element(screen.getByRole("img", { name: "Keine Werte" }))
    .toBeInTheDocument()
})

test("in a right-to-left grid the left arrow moves a header towards the end, announced in the grid's language", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      direction="rtl"
      data={orders}
      columns={columns.map((column) => ({ ...column, size: 100 }))}
      text={{
        columnMoved: ({ column, position, count }) =>
          `Spalte ${column} an Position ${position} von ${count} verschoben.`,
        columnMoveInstructions: "Leertaste drücken, um eine Spalte zu bewegen.",
      }}
      fillWidth={false}
      style={{ height: 300, width: 360 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const region = grid.getByRole("columnheader", { name: "Region" })
  ;(region.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowLeft}")
  await userEvent.keyboard("{ }")

  await expect
    .poll(() =>
      grid
        .getByRole("columnheader")
        .elements()
        .map((header) => header.textContent)
    )
    .toEqual(["Amount", "Region", "Paid"])
  await expect
    .poll(() =>
      [...document.querySelectorAll("[role=status]")].map(
        (status) => status.textContent
      )
    )
    .toContain("Spalte Region an Position 2 von 3 verschoben.")
  await expect
    .element(grid)
    .toHaveAccessibleDescription(
      "Leertaste drücken, um eine Spalte zu bewegen."
    )
})

interface Folder {
  id: string
  name: string
  children?: Folder[]
}

const folders: Folder[] = [
  { id: "a", name: "Dokumente", children: [{ id: "b", name: "Plan" }] },
]

test("Tree Data expand and collapse buttons are named from the text table", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Ordner"
      data={folders}
      columns={[{ accessorKey: "name", header: "Name" }]}
      getRowId={(folder) => folder.id}
      getSubRows={(folder) => folder.children}
      text={{ expandRow: "Aufklappen", collapseRow: "Zuklappen" }}
      style={{ height: 300, width: 400 }}
    />
  )
  const tree = screen.getByRole("treegrid", { name: "Ordner" })
  await tree.getByRole("button", { name: "Aufklappen" }).click()
  await expect
    .element(tree.getByRole("button", { name: "Zuklappen" }))
    .toBeVisible()
})

test("sort changes are announced from the text table", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      text={{
        sortAscending: ({ column }) => `${column} aufsteigend`,
        sortDescending: ({ column }) => `${column} absteigend`,
        sortedBy: ({ columns }) => `Sortiert nach ${columns.join(", dann ")}`,
        sortRemoved: "Sortierung entfernt",
      }}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  const announcement = () =>
    document.querySelector("[data-slot=data-grid-sort-announcer]")?.textContent
  const sortButton = (name: string) =>
    grid
      .getByRole("columnheader", { name })
      .getByRole("button", { name, exact: true })

  await sortButton("Region").click()
  await sortButton("Amount").click({ modifiers: ["Shift"] })
  await sortButton("Amount").click({ modifiers: ["Shift"] })
  await expect
    .poll(announcement)
    .toBe("Sortiert nach Region aufsteigend, dann Amount absteigend")
  await sortButton("Region").click()
  await sortButton("Region").click()
  await expect.poll(announcement).toBe("Sortierung entfernt")
})

test("in a right-to-left grid, dragging a header's left edge to the left widens the column", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      direction="rtl"
      data={orders}
      columns={columns.map((column) => ({ ...column, size: 100 }))}
      fillWidth={false}
      style={{ height: 300, width: 360 }}
    />
  )
  const header = screen.getByRole("columnheader", { name: "Region" })
  await expect.element(header).toBeVisible()
  const handle = header
    .element()
    .querySelector("[data-slot=data-grid-column-resize-handle]") as HTMLElement
  const grid = screen.getByRole("grid", { name: "Orders" }).element()
  const from = handle.getBoundingClientRect()
  const box = grid.getBoundingClientRect()
  expect(Math.round(from.left)).toBe(
    Math.round(header.element().getBoundingClientRect().left)
  )
  await userEvent.dragAndDrop(
    page.elementLocator(handle),
    page.elementLocator(grid),
    {
      targetPosition: {
        x: from.left + from.width / 2 - box.left - 40,
        y: from.top + from.height / 2 - box.top,
      },
    }
  )
  await expect
    .poll(() => header.element().getBoundingClientRect().width)
    .toBeCloseTo(140, -1)
})

test("row selection checkboxes are named from the text table", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      enableRowSelection
      text={{ selectRow: "Zeile auswählen", selectAllRows: "Alle auswählen" }}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("checkbox", { name: "Alle auswählen" }))
    .toBeVisible()
  expect(
    grid.getByRole("checkbox", { name: "Zeile auswählen" }).elements()
  ).toHaveLength(3)
})

const statusText = () =>
  document.querySelector('[data-slot="data-grid-status"]')?.textContent

const emptyText: Partial<DataGridText> = {
  loadingRows: "Zeilen werden geladen",
  noRows: "Keine Zeilen",
  noMatchingRows: "Keine Zeilen passen zu den Filtern",
  clearFilters: "Filter löschen",
}

test("loading and empty states speak the grid's language", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={[]}
      columns={columns}
      loading
      text={emptyText}
      style={{ height: 300, width: 600 }}
    />
  )
  await expect.poll(statusText).toBe("Zeilen werden geladen")
  await screen.rerender(
    <DataGrid
      aria-label="Orders"
      data={[]}
      columns={columns}
      loading={false}
      text={emptyText}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("gridcell", { name: "Keine Zeilen" }))
    .toBeVisible()
  expect(statusText()).toBe("Keine Zeilen")
})

test("the no-matches state and its clear button are translated", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      initialState={{ columnFilters: [{ id: "region", value: "West" }] }}
      text={emptyText}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByText("Keine Zeilen passen zu den Filtern"))
    .toBeVisible()
  await grid.getByRole("button", { name: "Filter löschen" }).click()
  await expect
    .element(grid.getByRole("gridcell", { name: "South" }))
    .toBeVisible()
})

test("filter buttons, the Condition Filter, quick search and Column Group toggles are translated", async () => {
  const text: Partial<DataGridText> = {
    columnFilter: ({ column }) => `${column} filtern`,
    columnFilterFiltered: ({ column }) => `${column} filtern (gefiltert)`,
    conditionFilterCondition: "Bedingung",
    conditionFilterValue: "Wert",
    conditionFilterSecond: ({ label }) => `Zweite ${label}`,
    conditionFilterJoin: "Bedingungen verknüpfen",
    conditionFilterAnd: "UND",
    conditionFilterOr: "ODER",
    conditionFilterClear: "Zurücksetzen",
    filterConditionContains: "Enthält",
    quickSearch: "Suchen",
    quickSearchPlaceholder: "Suchen …",
    expandColumnGroup: ({ column }) => `${column} aufklappen`,
    collapseColumnGroup: ({ column }) => `${column} zuklappen`,
  }
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={[
        {
          id: "place",
          header: "Place",
          collapsible: true,
          columns: [
            { accessorKey: "region", header: "Region" },
            {
              accessorKey: "amount",
              header: "Amount",
              columnGroupShow: "expanded",
            },
          ],
        },
      ]}
      quickSearch
      text={text}
      style={{ height: 300, width: 600 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Orders" })

  await expect
    .element(screen.getByRole("searchbox", { name: "Suchen" }))
    .toHaveAttribute("placeholder", "Suchen …")
  await expect
    .element(grid.getByRole("button", { name: "Place zuklappen" }))
    .toBeVisible()
  await grid
    .getByRole("button", { name: "Region filtern", exact: true })
    .click()
  const dialog = page.getByRole("dialog", { name: "Region filtern" })
  const condition = dialog.getByRole("combobox", { name: "Bedingung" })
  await expect.element(condition).toHaveDisplayValue("Enthält")
  await dialog.getByRole("textbox", { name: "Wert" }).fill("o")
  await expect
    .element(dialog.getByRole("radiogroup", { name: "Bedingungen verknüpfen" }))
    .toBeVisible()
  await expect.element(dialog.getByText("UND")).toBeVisible()
  await expect.element(dialog.getByText("ODER")).toBeVisible()
  await expect
    .element(dialog.getByRole("combobox", { name: "Zweite Bedingung" }))
    .toBeVisible()
  await expect
    .element(dialog.getByRole("button", { name: "Zurücksetzen" }))
    .toBeEnabled()
  await expect
    .element(
      grid.getByRole("button", {
        name: "Region filtern (gefiltert)",
        exact: true,
      })
    )
    .toBeVisible()
})
