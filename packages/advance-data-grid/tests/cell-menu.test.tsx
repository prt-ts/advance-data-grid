import {
  applyEditTransactionToRows,
  DataGrid,
  DataGridBody,
  DataGridCellMenu,
  DataGridCellMenuItems,
  DataGridHeader,
  DataGridRoot,
  useDataGrid,
  type DataGridColumnDef,
  type DataGridProps,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { afterEach, beforeEach, expect, test } from "vitest"
import { page, userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Order {
  id: string
  product: string
  region: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Lamp", region: "North", quantity: 3 },
  { id: "b", product: "Chair", region: "South", quantity: 12 },
  { id: "c", product: "Desk", region: "North", quantity: 7 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", size: 150, editable: true },
  { accessorKey: "region", header: "Region", size: 150, editable: true },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

// The system clipboard, as the Async Clipboard API exposes it.
let clipboard: { text: string; html: string }
const realClipboard = Object.getOwnPropertyDescriptor(
  Navigator.prototype,
  "clipboard"
)
beforeEach(() => {
  clipboard = { text: "", html: "" }
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      write: async (items: ClipboardItem[]) => {
        const [item] = items
        clipboard = {
          text: await (await item!.getType("text/plain")).text(),
          html: await (await item!.getType("text/html")).text(),
        }
      },
      writeText: async (text: string) => {
        clipboard = { text, html: "" }
      },
      readText: async () => clipboard.text,
    },
  })
})
afterEach(() => {
  delete (navigator as { clipboard?: unknown }).clipboard
  if (realClipboard) {
    Object.defineProperty(Navigator.prototype, "clipboard", realClipboard)
  }
})

function renderOrders(
  options: Partial<DataGridProps<Order>> = {},
  received: EditTransaction[] = []
) {
  function Orders() {
    const [data, setData] = useState(orders)
    return (
      <DataGrid
        aria-label="Orders"
        data={data}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 300, width: 600 }}
        onEditTransaction={(transaction) => {
          received.push(transaction)
          setData((rows) =>
            applyEditTransactionToRows(rows, transaction, (row) => row.id)
          )
        }}
        {...options}
      />
    )
  }
  return render(<Orders />)
}

const cell = (grid: Locator, text: string) =>
  grid.getByRole("gridcell", { name: text, exact: true })
const menu = () => page.getByRole("menu")
const menuItems = () =>
  menu()
    .getByRole("menuitem")
    .elements()
    .map((item) => item.textContent)

test("right-clicking a cell opens the cell menu; Copy writes the cell to the clipboard", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })

  await cell(grid, "Chair").click({ button: "right" })
  await expect.element(menu()).toBeVisible()
  expect(menuItems()).toEqual([
    "Copy",
    "Copy with headers",
    "Cut",
    "Paste",
    "Export to CSV",
    "Pin row to top",
    "Pin row to bottom",
    "Auto-size this column",
    "Auto-size all columns",
  ])
  await expect.element(cell(grid, "Chair")).toHaveAttribute("tabindex", "0")

  await menu().getByRole("menuitem", { name: "Copy", exact: true }).click()
  await expect.element(menu()).not.toBeInTheDocument()
  await expect.poll(() => clipboard.text).toBe("Chair")
  expect(clipboard.html).toContain("<td>Chair</td>")
  await expect.element(cell(grid, "Chair")).toHaveFocus()
})

test("right-clicking inside a Cell Range keeps it; outside it moves focus to that cell", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })

  await cell(grid, "Lamp").click()
  await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}")
  await cell(grid, "South").click({ button: "right" })
  await menu()
    .getByRole("menuitem", { name: "Copy with headers", exact: true })
    .click()
  await expect
    .poll(() => clipboard.text)
    .toBe("Product\tRegion\nLamp\tNorth\nChair\tSouth")
  await expect
    .element(cell(grid, "South"))
    .toHaveAttribute("aria-selected", "true")

  await cell(grid, "Desk").click({ button: "right" })
  await expect.element(cell(grid, "Desk")).toHaveAttribute("tabindex", "0")
  await expect.element(cell(grid, "South")).not.toHaveAttribute("aria-selected")
  await menu().getByRole("menuitem", { name: "Copy", exact: true }).click()
  await expect.poll(() => clipboard.text).toBe("Desk")
})

test("Shift+F10 and the Menu key open the menu on the Focused Cell; it works from the keyboard and returns focus", async () => {
  const received: EditTransaction[] = []
  const screen = await renderOrders({}, received)
  const grid = screen.getByRole("grid", { name: "Orders" })

  await cell(grid, "Lamp").click()
  clipboard.text = "Stool"
  await userEvent.keyboard("{Shift>}{F10}{/Shift}")
  await expect.element(menu()).toBeVisible()
  await expect
    .element(menu().getByRole("menuitem", { name: "Copy", exact: true }))
    .toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}")
  await expect
    .element(menu().getByRole("menuitem", { name: "Paste", exact: true }))
    .toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await expect.element(menu()).not.toBeInTheDocument()
  await expect.element(cell(grid, "Stool")).toBeVisible()
  expect(received.at(-1)?.changes).toMatchObject([
    { rowId: "a", columnId: "product", oldValue: "Lamp", newValue: "Stool" },
  ])
  await expect.element(cell(grid, "Stool")).toHaveFocus()

  await userEvent.keyboard("{ContextMenu}")
  await expect.element(menu()).toBeVisible()
  await userEvent.keyboard("{Escape}")
  await expect.element(menu()).not.toBeInTheDocument()
  await expect.element(cell(grid, "Stool")).toHaveFocus()
})

test("Pin row to top pins the right-clicked row", async () => {
  const screen = await renderOrders()
  const grid = screen.getByRole("grid", { name: "Orders" })

  await cell(grid, "Desk").click({ button: "right" })
  await menu().getByRole("menuitem", { name: "Pin row to top" }).click()
  const rows = grid.getByRole("row").elements()
  expect(rows[1]?.textContent).toContain("Desk")

  await cell(grid, "Desk").click({ button: "right" })
  expect(menuItems()).toContain("Unpin row")
})

test("consumers add, remove and reorder cell menu items through cellMenuItems", async () => {
  const picked: string[] = []
  const screen = await renderOrders({
    cellMenuItems: (items, { cell }) => [
      {
        id: "showDetails",
        label: `Details for ${String(cell.getValue())}`,
        group: "custom",
        onSelect: () => picked.push(cell.row.id),
      },
      ...items.filter((item) => item.group === "clipboard").reverse(),
    ],
  })
  const grid = screen.getByRole("grid", { name: "Orders" })

  await cell(grid, "Chair").click({ button: "right" })
  expect(menuItems()).toEqual([
    "Details for Chair",
    "Paste",
    "Cut",
    "Copy with headers",
    "Copy",
  ])
  await menu().getByRole("menuitem", { name: "Details for Chair" }).click()
  expect(picked).toEqual(["b"])
})

test("blocks take a custom cell menu; null leaves the browser's menu", async () => {
  function Orders({ none }: { none?: boolean }) {
    const grid = useDataGrid({
      data: orders,
      columns,
      getRowId: (order) => order.id,
    })
    return (
      <DataGridRoot grid={grid} aria-label="Orders" style={{ height: 300 }}>
        <DataGridHeader />
        <DataGridBody
          cellMenu={
            none ? null : (
              <DataGridCellMenu<Order>>
                {({ cell, items }) => (
                  <>
                    <p>{cell.row.original.product}</p>
                    <DataGridCellMenuItems items={items.slice(0, 1)} />
                  </>
                )}
              </DataGridCellMenu>
            )
          }
        />
      </DataGridRoot>
    )
  }
  const screen = await render(<Orders />)
  const grid = screen.getByRole("grid", { name: "Orders" })
  await cell(grid, "Desk").click({ button: "right" })
  await expect.element(menu().getByText("Desk")).toBeVisible()
  expect(menuItems()).toEqual(["Copy"])
  await userEvent.keyboard("{Escape}")

  await screen.rerender(<Orders none />)
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
  })
  cell(grid, "Desk").element().dispatchEvent(event)
  expect(event.defaultPrevented).toBe(false)
  await expect.element(menu()).not.toBeInTheDocument()
})
