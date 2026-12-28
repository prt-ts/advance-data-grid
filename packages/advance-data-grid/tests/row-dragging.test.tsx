import {
  applyRowMove,
  createRowDragColumn,
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
  type DataGridRowMove,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { afterEach, expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3 },
  { id: "b", product: "Quiet Chair", quantity: 12 },
  { id: "c", product: "Blue Desk", quantity: 1 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

function renderHost(
  props: Partial<React.ComponentProps<typeof DataGrid<Order>>> = {},
  data: Order[] = orders
) {
  const moves: DataGridRowMove[] = []
  function Host() {
    const [rows, setRows] = useState(data)
    return (
      <DataGrid
        aria-label="Orders"
        data={rows}
        columns={columns}
        getRowId={(order) => order.id}
        enableRowDragging
        onRowMove={(move) => {
          moves.push(move)
          setRows((old) => applyRowMove(old, move))
        }}
        style={{ height: 300, width: 500 }}
        {...props}
      />
    )
  }
  return render(<Host />).then((screen) => ({
    screen,
    moves,
    grid: screen.getByRole("grid", { name: "Orders" }),
  }))
}

function products(grid: Locator) {
  return grid
    .getByRole("row")
    .elements()
    .slice(1)
    .sort(
      (a, b) =>
        Number(a.getAttribute("aria-rowindex")) -
        Number(b.getAttribute("aria-rowindex"))
    )
    .map(
      (row) =>
        row.querySelectorAll("[role=gridcell]")[1]?.textContent ?? undefined
    )
}

// product names top to bottom where the rows show now (moving rows glide there)
function shownProducts(grid: Locator) {
  return grid
    .getByRole("row")
    .elements()
    .slice(1)
    .map((row) => ({
      top: Math.round(row.getBoundingClientRect().top),
      product: row.querySelectorAll("[role=gridcell]")[1]?.textContent,
    }))
    .sort((a, b) => a.top - b.top)
    .map((row) => row.product)
}

function status() {
  return [...document.querySelectorAll("[role=status]")]
    .map((region) => region.textContent)
    .join(" ")
}

// dnd-kit swallows clicks for 50ms after a pointer drag; keep that out of the next test.
afterEach(() => new Promise((resolve) => setTimeout(resolve, 60)))

async function moveWithKeyboard(handle: Locator, ...arrows: string[]) {
  ;(handle.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  for (const arrow of arrows) await userEvent.keyboard(`{${arrow}}`)
  await userEvent.keyboard("{ }")
}

test("a row can be moved from the keyboard with its drag handle and the host receives the move", async () => {
  const { grid, moves } = await renderHost()

  await moveWithKeyboard(
    grid.getByRole("button", { name: "Move row Red Lamp" }),
    "ArrowDown"
  )

  await expect
    .poll(() => products(grid))
    .toEqual(["Quiet Chair", "Red Lamp", "Blue Desk"])
  expect(moves).toEqual([
    { rowId: "a", targetRowId: "b", fromIndex: 0, toIndex: 1 },
  ])
  await expect.poll(status).toContain("Row Red Lamp moved to position 2 of 3.")
})

test("dragging a row's handle with the pointer shows where it will drop and moves it there", async () => {
  const { grid, moves } = await renderHost()
  const handle = grid.getByRole("button", { name: "Move row Blue Desk" })
  const redLamp = grid.getByRole("row", { name: /Red Lamp/ })
  // Red Lamp's handle steps aside mid-drag; the drop happens where it was
  const gridRect = grid.element().getBoundingClientRect()
  const firstSlot = grid
    .getByRole("button", { name: "Move row Red Lamp" })
    .element()
    .getBoundingClientRect()
  const dropPoint = {
    x: firstSlot.left + firstSlot.width / 2 - gridRect.left,
    y: firstSlot.top + firstSlot.height / 2 - gridRect.top,
  }

  await userEvent.pointer([{ target: handle, keys: "[MouseLeft>]" }])
  await userEvent.pointer([
    { target: grid.getByRole("button", { name: "Move row Quiet Chair" }) },
  ])
  await userEvent.pointer([{ target: grid, coords: dropPoint }])

  await expect.element(redLamp).toHaveAttribute("data-drop-position", "before")
  await expect
    .element(grid.getByRole("row", { name: /Blue Desk/ }))
    .toHaveAttribute("data-dragging")
  // before the drop, the rows already show the order it would make
  await expect
    .poll(() => shownProducts(grid))
    .toEqual(["Blue Desk", "Red Lamp", "Quiet Chair"])
  expect(products(grid)).toEqual(["Red Lamp", "Quiet Chair", "Blue Desk"])

  await userEvent.pointer([
    { target: grid, coords: dropPoint, keys: "[/MouseLeft]" },
  ])

  await expect
    .poll(() => products(grid))
    .toEqual(["Blue Desk", "Red Lamp", "Quiet Chair"])
  expect(moves).toEqual([
    { rowId: "c", targetRowId: "a", fromIndex: 2, toIndex: 0 },
  ])
  await expect.element(redLamp).not.toHaveAttribute("data-drop-position")
})

test("rows can't be moved while the grid is sorted", async () => {
  const { grid, moves } = await renderHost({
    columns: [{ ...columns[0]!, enableSorting: true }, columns[1]!],
  })
  const sortButton = grid.getByRole("button", { name: "Product" })

  await sortButton.click()
  await expect
    .element(grid.getByRole("button", { name: "Move row Red Lamp" }))
    .toBeDisabled()
  await expect
    .poll(() => products(grid))
    .toEqual(["Blue Desk", "Quiet Chair", "Red Lamp"])
  expect(moves).toEqual([])

  await sortButton.click()
  await sortButton.click()
  await expect
    .element(grid.getByRole("button", { name: "Move row Red Lamp" }))
    .toBeEnabled()
})

test("a row dragged past the edge scrolls the grid and can drop on a row that wasn't on screen", async () => {
  const many = Array.from({ length: 200 }, (_, index) => ({
    id: `r${index}`,
    product: `Product ${index}`,
    quantity: index,
  }))
  const { grid, moves } = await renderHost({}, many)
  const scroller = grid.element() as HTMLElement
  const box = scroller.getBoundingClientRect()

  await userEvent.pointer([
    {
      target: grid.getByRole("button", { name: "Move row Product 0" }),
      keys: "[MouseLeft>]",
    },
  ])
  await userEvent.pointer([
    { target: grid, coords: { x: 20, y: box.height / 2 } },
  ])
  await userEvent.pointer([
    { target: grid, coords: { x: 20, y: box.height - 4 } },
  ])
  // scrolls a step per frame, so slow machines need more than the default second
  await expect
    .poll(() => scroller.scrollTop, { timeout: 10_000 })
    .toBeGreaterThan(400)
  await userEvent.pointer([
    { target: grid, coords: { x: 20, y: box.height / 2 } },
  ])
  await userEvent.pointer([
    {
      target: grid,
      coords: { x: 20, y: box.height / 2 },
      keys: "[/MouseLeft]",
    },
  ])

  await expect.poll(() => moves.length).toBe(1)
  expect(moves[0]).toMatchObject({ rowId: "r0", fromIndex: 0 })
  expect(moves[0]!.toIndex).toBeGreaterThan(10)
})

test("a row dragged up from the first row doesn't drop onto the headers", async () => {
  const { grid, moves } = await renderHost()

  await moveWithKeyboard(
    grid.getByRole("button", { name: "Move row Red Lamp" }),
    "ArrowUp"
  )

  await expect.poll(status).toContain("Row Red Lamp")
  expect(moves).toEqual([])
  expect(products(grid)).toEqual(["Red Lamp", "Quiet Chair", "Blue Desk"])
  expect(
    grid
      .getByRole("columnheader")
      .elements()
      .map((header) => header.textContent)
  ).toEqual(["Move row", "Product", "Quantity"])
})

test("a hand-built grid adds the drag handle column itself and describes how to move rows", async () => {
  const moves: DataGridRowMove[] = []
  function Blocks() {
    const [rows, setRows] = useState(orders)
    const grid = useDataGrid({
      data: rows,
      columns: [createRowDragColumn<Order>(), ...columns],
      getRowId: (order) => order.id,
      enableRowDragging: true,
      getRowLabel: (order) => order.product.toUpperCase(),
      onRowMove: (move) => {
        moves.push(move)
        setRows((old) => applyRowMove(old, move))
      },
    })
    return (
      <DataGridRoot
        grid={grid}
        aria-label="Orders"
        style={{ height: 300, width: 500 }}
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  const screen = await render(<Blocks />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  const handle = grid.getByRole("button", { name: "Move row QUIET CHAIR" })

  await expect
    .element(handle)
    .toHaveAccessibleDescription(/To move a row, focus its drag handle/)
  await moveWithKeyboard(handle, "ArrowUp")

  await expect
    .poll(() => products(grid))
    .toEqual(["Quiet Chair", "Red Lamp", "Blue Desk"])
  expect(moves).toEqual([
    { rowId: "b", targetRowId: "a", fromIndex: 1, toIndex: 0 },
  ])
})

test("a row moved up from the keyboard stays among the rows instead of jumping to the Group Panel", async () => {
  const { screen, grid, moves } = await renderHost({ groupPanel: true })

  await moveWithKeyboard(
    grid.getByRole("button", { name: "Move row Quiet Chair" }),
    "ArrowUp",
    "ArrowUp"
  )

  await expect
    .poll(() => products(grid))
    .toEqual(["Quiet Chair", "Red Lamp", "Blue Desk"])
  expect(moves).toEqual([
    { rowId: "b", targetRowId: "a", fromIndex: 1, toIndex: 0 },
  ])
  await expect
    .element(screen.getByRole("group", { name: "Row grouping" }))
    .toHaveTextContent("Drag a column header here to group rows")
})

test("a header dropped on the Group Panel still groups when rows can be dragged, and grouping turns row dragging off", async () => {
  const { screen, moves } = await renderHost({ groupPanel: true })
  const product = screen
    .getByRole("grid", { name: "Orders" })
    .getByRole("columnheader", { name: "Product" })

  ;(product.element() as HTMLElement).focus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")

  const tree = screen.getByRole("treegrid", { name: "Orders" })
  await expect
    .element(tree.getByRole("row", { name: /Red Lamp \(1\)/ }))
    .toBeVisible()
  // dnd-kit swallows clicks for 50ms after a drag
  await new Promise((resolve) => setTimeout(resolve, 100))
  await screen
    .getByRole("group", { name: "Row grouping" })
    .getByRole("button", { name: "Expand all" })
    .click()

  const handle = tree.getByRole("button", { name: "Move row Red Lamp" })
  await expect.element(handle).toBeDisabled()
  expect(moves).toEqual([])
})

test("pinned rows get no drag handle and the others still move among themselves", async () => {
  const { grid, moves } = await renderHost({
    initialState: { rowPinning: { top: ["a"], bottom: [] } },
  })

  await expect
    .element(grid.getByRole("row", { name: /Red Lamp/ }))
    .toBeVisible()
  expect(
    grid.getByRole("button", { name: "Move row Red Lamp" }).elements()
  ).toHaveLength(0)

  await moveWithKeyboard(
    grid.getByRole("button", { name: "Move row Blue Desk" }),
    "ArrowUp",
    "ArrowUp"
  )

  await expect
    .poll(() => moves)
    .toEqual([{ rowId: "c", targetRowId: "b", fromIndex: 2, toIndex: 1 }])
})

const focusedCell = (grid: Locator) =>
  grid.element().querySelector<HTMLElement>('[role="gridcell"][data-tab-stop]')

test("the drag handle is out of the tab order; Space on the focused drag cell moves the row from the keyboard", async () => {
  const { grid, moves } = await renderHost()
  const handle = grid.getByRole("button", { name: "Move row Red Lamp" })
  await expect.element(handle).toHaveAttribute("tabindex", "-1")

  await grid.getByRole("gridcell", { name: "Red Lamp" }).click()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.poll(() => focusedCell(grid)?.dataset.columnId).toBe("drag")
  expect(focusedCell(grid)).toBe(document.activeElement)

  // Space picks the row up; the arrows then belong to the drag, not to grid focus.
  await userEvent.keyboard("{ }")
  await expect.element(handle).toHaveAttribute("data-dragging", "true")
  await userEvent.keyboard("{ArrowDown}")
  await userEvent.keyboard("{ArrowDown}")
  await userEvent.keyboard("{ }")

  await expect
    .poll(() => products(grid))
    .toEqual(["Quiet Chair", "Blue Desk", "Red Lamp"])
  expect(moves).toEqual([
    { rowId: "a", targetRowId: "c", fromIndex: 0, toIndex: 2 },
  ])
})

test("after a keyboard row drop the Focused Cell stays on the moved row", async () => {
  const { grid } = await renderHost()
  await grid.getByRole("gridcell", { name: "Red Lamp" }).click()
  await userEvent.keyboard("{ArrowLeft}")
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowDown}")
  await userEvent.keyboard("{ }")

  await expect
    .poll(() => products(grid))
    .toEqual(["Quiet Chair", "Red Lamp", "Blue Desk"])
  await expect
    .poll(() => focusedCell(grid)?.closest("[role=row]")?.textContent)
    .toContain("Red Lamp")
  expect(focusedCell(grid)?.dataset.columnId).toBe("drag")
  expect(
    focusedCell(grid)?.closest("[role=row]")?.getAttribute("aria-rowindex")
  ).toBe("3")
})

test("with the keyboard, a header reached by arrows drops on the Group Panel and a row drag stays among the rows", async () => {
  const { screen, grid, moves } = await renderHost({ groupPanel: true })
  const panel = screen.getByRole("group", { name: "Row grouping" })

  // A row picked up from its drag cell doesn't reach the panel or the headers.
  await grid.getByRole("gridcell", { name: "Quiet Chair" }).click()
  await userEvent.keyboard("{ArrowLeft}")
  await expect.poll(() => focusedCell(grid)?.dataset.columnId).toBe("drag")
  await userEvent.keyboard("{ }")
  for (let i = 0; i < 3; i++) await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")
  await expect
    .poll(() => products(grid))
    .toEqual(["Quiet Chair", "Red Lamp", "Blue Desk"])
  expect(moves).toEqual([
    { rowId: "b", targetRowId: "a", fromIndex: 1, toIndex: 0 },
  ])
  await expect
    .element(panel)
    .toHaveTextContent("Drag a column header here to group rows")

  // Up from the first row reaches the headers; Space picks the column up, Up reaches the panel.
  await grid.getByRole("gridcell", { name: "Quiet Chair" }).click()
  await userEvent.keyboard("{ArrowUp}")
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toHaveFocus()
  await userEvent.keyboard("{ }")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard("{ }")
  const tree = screen.getByRole("treegrid", { name: "Orders" })
  await expect
    .element(tree.getByRole("row", { name: /Red Lamp \(1\)/ }))
    .toBeVisible()
  await expect
    .element(panel.getByRole("button", { name: "Remove Product grouping" }))
    .toBeVisible()
})

test("row dragging and Group Panel text comes from the text table", async () => {
  const { screen, grid } = await renderHost({
    groupPanel: true,
    text: {
      moveRow: ({ row }) => `Zeile ${row} verschieben`,
      groupPanel: "Zeilengruppierung",
      groupPanelEmpty: "Spaltenkopf hierher ziehen",
      rowMoved: ({ row, position, count }) =>
        `Zeile ${row} an Position ${position} von ${count} verschoben.`,
    },
  })

  await expect
    .element(screen.getByRole("group", { name: "Zeilengruppierung" }))
    .toHaveTextContent("Spaltenkopf hierher ziehen")
  await moveWithKeyboard(
    grid.getByRole("button", { name: "Zeile Red Lamp verschieben" }),
    "ArrowDown"
  )
  await expect
    .poll(status)
    .toContain("Zeile Red Lamp an Position 2 von 3 verschoben.")
})
