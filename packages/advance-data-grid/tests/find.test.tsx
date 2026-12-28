import "./host-theme.css"

import {
  DataGrid,
  DataGridBody,
  DataGridFind,
  DataGridHeader,
  DataGridRoot,
  useDataGrid,
  type DataGridColumnDef,
  type DataGridState,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  colour: string
  stock: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", colour: "Red", stock: 3 },
  { id: "p2", name: "Chair", colour: "Blue", stock: 12 },
  { id: "p3", name: "Desk", colour: "Oak", stock: 5 },
  { id: "p4", name: "Red lamp", colour: "Green", stock: 1200 },
]

const productColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "colour", header: "Colour" },
  { accessorKey: "stock", header: "Stock", dataType: "number" },
]

async function renderProducts(
  props: Partial<Parameters<typeof DataGrid<Product>>[0]> = {}
) {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={productColumns}
      getRowId={(product) => product.id}
      style={{ height: 300, width: 400 }}
      {...props}
    />
  )
  const grid = screen.getByRole("grid", { name: "Products" })
  const cell = (name: string) => grid.getByRole("gridcell", { name })
  return { screen, grid, cell }
}

// Whether the last keydown reached the page with its default (the browser's own find) cancelled.
function watchDefaultPrevented() {
  let prevented: boolean | undefined
  const listener = (event: KeyboardEvent) => {
    prevented = event.defaultPrevented
  }
  window.addEventListener("keydown", listener)
  return () => {
    window.removeEventListener("keydown", listener)
    return prevented
  }
}

test("Ctrl/Cmd+F in the grid opens find instead of the browser's find", async () => {
  const { screen, cell } = await renderProducts()
  expect(screen.container.querySelector('[role="search"]')).toBeNull()
  await cell("Lamp").click()

  const stop = watchDefaultPrevented()
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  expect(stop()).toBe(true)

  const input = screen.getByRole("searchbox", { name: "Find in grid" })
  await expect.element(input).toHaveFocus()
})

const highlighted = (grid: Locator) =>
  [...grid.element().querySelectorAll("[data-find-match]")].map(
    (cell) => `${cell.textContent}:${cell.getAttribute("data-find-match")}`
  )

async function openFind(cell: Locator, query: string) {
  await cell.click()
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  await userEvent.keyboard(query)
}

test("matching cells are highlighted, matching the displayed text in any case", async () => {
  const { screen, grid, cell } = await renderProducts()
  await openFind(cell("Lamp"), "red")
  await expect
    .poll(() => highlighted(grid))
    .toEqual(["Red:match", "Red lamp:match"])
  const status = screen
    .getByRole("search")
    .element()
    .querySelector("[aria-live]")!
  expect(status.textContent).toBe("2 matches")

  const match = getComputedStyle(cell("Red").element()).backgroundColor
  const plain = getComputedStyle(cell("Blue").element()).backgroundColor
  expect(match).not.toBe(plain)

  // Formatted numbers match as shown.
  await userEvent.clear(screen.getByRole("searchbox", { name: "Find in grid" }))
  await userEvent.keyboard("1,200")
  await expect.poll(() => highlighted(grid)).toEqual(["1,200:match"])

  await userEvent.clear(screen.getByRole("searchbox", { name: "Find in grid" }))
  await userEvent.keyboard("zebra")
  await expect.poll(() => status.textContent).toBe("No matches")
  expect(highlighted(grid)).toEqual([])
})

test("Enter and Shift+Enter step through matches, focusing each and announcing its position", async () => {
  const { screen, grid, cell } = await renderProducts()
  await openFind(cell("Lamp"), "lamp")
  const status = screen
    .getByRole("search")
    .element()
    .querySelector("[aria-live]")!
  await expect.poll(() => status.textContent).toBe("1 of 2")
  expect(highlighted(grid)).toEqual(["Lamp:active", "Red lamp:match"])

  await userEvent.keyboard("{Enter}")
  await expect.poll(() => status.textContent).toBe("2 of 2")
  expect(highlighted(grid)).toEqual(["Lamp:match", "Red lamp:active"])
  expect(cell("Red lamp").element().hasAttribute("data-tab-stop")).toBe(true)
  // Typing goes on in the find box.
  await expect.element(screen.getByRole("searchbox")).toHaveFocus()

  await userEvent.keyboard("{Enter}")
  await expect.poll(() => status.textContent).toBe("1 of 2")
  await userEvent.keyboard("{Shift>}{Enter}{/Shift}")
  await expect.poll(() => status.textContent).toBe("2 of 2")

  await screen.getByRole("button", { name: "Previous match" }).click()
  await expect.poll(() => status.textContent).toBe("1 of 2")
  await screen.getByRole("button", { name: "Next match" }).click()
  await expect.poll(() => status.textContent).toBe("2 of 2")
})

test("Escape closes find, clears the highlights and returns focus to the match", async () => {
  const { screen, grid, cell } = await renderProducts()
  await openFind(cell("Lamp"), "oak")
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => highlighted(grid)).toEqual(["Oak:active"])

  await userEvent.keyboard("{Escape}")
  await expect.element(cell("Oak")).toHaveFocus()
  expect(screen.container.querySelector('[role="search"]')).toBeNull()
  expect(highlighted(grid)).toEqual([])

  // Find opens again with the last query selected.
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  const input = screen.getByRole("searchbox", { name: "Find in grid" })
  await expect.element(input).toHaveValue("oak")
  await expect.poll(() => highlighted(grid)).toEqual(["Oak:active"])
  await screen.getByRole("button", { name: "Close find" }).click()
  expect(screen.container.querySelector('[role="search"]')).toBeNull()
})

interface Row {
  id: string
  label: string
  [key: `c${number}`]: string
}

const manyRows: Row[] = Array.from({ length: 5000 }, (_, index) => {
  const row: Row = { id: `r${index}`, label: `Row ${index}` }
  for (let column = 0; column < 30; column++)
    row[`c${column}`] = `${index}.${column}`
  return row
})
manyRows[4321]!.c25 = "needle"
manyRows[10]!.c0 = "needle"

const manyColumns: DataGridColumnDef<Row>[] = [
  { accessorKey: "label", header: "Label" },
  ...Array.from({ length: 30 }, (_, column) => ({
    accessorKey: `c${column}` as const,
    header: `C${column}`,
  })),
]

test("matches in rows and columns that aren't on screen count, and stepping scrolls to them", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Many"
      data={manyRows}
      columns={manyColumns}
      getRowId={(row) => row.id}
      style={{ height: 300, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Many" })
  await openFind(grid.getByRole("gridcell", { name: "Row 0" }), "needle")
  const status = screen
    .getByRole("search")
    .element()
    .querySelector("[aria-live]")!
  await expect.poll(() => status.textContent).toBe("2 matches")

  await userEvent.keyboard("{Enter}")
  await expect.poll(() => status.textContent).toBe("1 of 2")
  await expect.poll(() => highlighted(grid)).toEqual(["needle:active"])
  expect(
    grid.getByRole("gridcell", { name: "Row 10", exact: true }).element()
  ).toBeTruthy()

  await userEvent.keyboard("{Enter}")
  await expect.poll(() => status.textContent).toBe("2 of 2")
  await expect.poll(() => highlighted(grid)).toEqual(["needle:active"])
  const active = grid.element().querySelector('[data-find-match="active"]')!
  const view = grid.element().getBoundingClientRect()
  const rect = active.getBoundingClientRect()
  expect(rect.top).toBeGreaterThanOrEqual(view.top)
  expect(rect.bottom).toBeLessThanOrEqual(view.bottom)
  expect(rect.left).toBeGreaterThanOrEqual(view.left)
  expect(rect.right).toBeLessThanOrEqual(view.right)
  expect(active.closest('[role="row"]')?.getAttribute("aria-rowindex")).toBe(
    String(4321 + 2)
  )
})

test("find state is controllable, and enableFind: false leaves Ctrl/Cmd+F to the browser", async () => {
  const changes: DataGridState["find"][] = []
  function Controlled() {
    const [find, setFind] = useState<DataGridState["find"]>({
      open: true,
      query: "blue",
    })
    const grid = useDataGrid({
      data: products,
      columns: productColumns,
      getRowId: (product) => product.id,
      state: { find },
      onFindChange: (updater) => {
        setFind((old) => {
          const next = typeof updater === "function" ? updater(old) : updater
          changes.push(next)
          return next
        })
      },
    })
    return (
      <DataGridRoot grid={grid} aria-label="Controlled" style={{ height: 200 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  const screen = await render(<Controlled />)
  const grid = screen.getByRole("grid", { name: "Controlled" })
  await expect.poll(() => highlighted(grid)).toEqual(["Blue:match"])
  await screen.getByRole("button", { name: "Close find" }).click()
  expect(changes.at(-1)).toEqual({ open: false, query: "blue" })
  await screen.unmount()

  const { cell } = await renderProducts({ enableFind: false })
  await cell("Lamp").click()
  const stop = watchDefaultPrevented()
  await userEvent.keyboard("{ControlOrMeta>}f{/ControlOrMeta}")
  expect(stop()).toBe(false)
})

test("blocks place the find bar with the find slot; its text is translatable", async () => {
  function Blocks() {
    const grid = useDataGrid({
      data: products,
      columns: productColumns,
      getRowId: (product) => product.id,
      text: {
        findInGrid: "Im Raster suchen",
        findMatchCount: ({ count }) => `${count} Treffer`,
      },
    })
    return (
      <DataGridRoot
        grid={grid}
        aria-label="Blocks"
        style={{ height: 200 }}
        find={<DataGridFind className="custom-find" />}
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  const screen = await render(<Blocks />)
  const grid = screen.getByRole("grid", { name: "Blocks" })
  await openFind(grid.getByRole("gridcell", { name: "Lamp" }), "e")
  const search = screen.getByRole("search")
  expect(search.element().classList.contains("custom-find")).toBe(true)
  await expect
    .element(screen.getByRole("searchbox", { name: "Im Raster suchen" }))
    .toHaveFocus()
  await expect
    .poll(() => search.element().querySelector("[aria-live]")!.textContent)
    .toBe("5 Treffer")
})
