import "./host-theme.css"

import {
  createRowSelectionColumn,
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  DataGridRow,
  type DataGridColumnDef,
  type DataGridProps,
  type RowSelectionState,
} from "@prt-ts/advance-data-grid"
import { useDataGrid, type GridRow } from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { render } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  price: number
}

const products: Product[] = [
  { id: "p1", name: "Red Lamp", price: 30 },
  { id: "p2", name: "Quiet Chair", price: 120 },
  { id: "p3", name: "Blue Lamp", price: 25 },
  { id: "p4", name: "Oak Desk", price: 300 },
  { id: "p5", name: "Green Lamp", price: 40 },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "price", header: "Price", dataType: "number" },
]

function ControlledGrid({
  onSelection = () => {},
  ...props
}: Partial<DataGridProps<Product>> & {
  onSelection?: (selection: RowSelectionState) => void
}) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  return (
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      enableRowSelection
      style={{ height: 400, width: 600 }}
      {...props}
      state={{ rowSelection, ...props.state }}
      onRowSelectionChange={(updater) => {
        setRowSelection((old: RowSelectionState) => {
          const next = typeof updater === "function" ? updater(old) : updater
          onSelection(next)
          return next
        })
      }}
    />
  )
}

test("a row's checkbox selects it and the consumer receives its id", async () => {
  let selection: RowSelectionState = {}
  const screen = await render(
    <ControlledGrid onSelection={(next) => (selection = next)} />
  )

  const row = screen.getByRole("row", { name: /Quiet Chair/ })
  await row.getByRole("checkbox", { name: "Select row" }).click()

  await expect.element(row).toHaveAttribute("aria-selected", "true")
  await expect
    .element(row.getByRole("checkbox", { name: "Select row" }))
    .toBeChecked()
  await expect
    .element(screen.getByRole("row", { name: /Red Lamp/ }))
    .toHaveAttribute("aria-selected", "false")
  await expect
    .element(screen.getByRole("grid", { name: "Products" }))
    .toHaveAttribute("aria-multiselectable", "true")
  expect(selection).toEqual({ p2: true })
})

function rowCheckbox(
  screen: Awaited<ReturnType<typeof render>>,
  name: string | RegExp
) {
  return screen
    .getByRole("row", { name })
    .getByRole("checkbox", { name: "Select row" })
}

test("Shift-click selects the range from the last clicked row", async () => {
  let selection: RowSelectionState = {}
  const screen = await render(
    <ControlledGrid onSelection={(next) => (selection = next)} />
  )

  await rowCheckbox(screen, /Quiet Chair/).click()
  await rowCheckbox(screen, /Oak Desk/).click({ modifiers: ["Shift"] })

  await expect.element(rowCheckbox(screen, /Blue Lamp/)).toBeChecked()
  await expect.element(rowCheckbox(screen, /Red Lamp/)).not.toBeChecked()
  await expect.element(rowCheckbox(screen, /Green Lamp/)).not.toBeChecked()
  expect(selection).toEqual({ p2: true, p3: true, p4: true })
})

const lampFilter = [{ id: "name", value: "Lamp" }]

test("the header checkbox selects every row matching the filter, then clears", async () => {
  let selection: RowSelectionState = {}
  const selectAll: unknown[] = []
  const screen = await render(
    <ControlledGrid
      onSelection={(next) => (selection = next)}
      initialState={{ columnFilters: lampFilter }}
      onRowSelectAllChange={(updater) => selectAll.push(updater)}
    />
  )

  const header = screen.getByRole("checkbox", {
    name: "Select all matching rows",
  })
  await header.click()

  await expect.element(header).toBeChecked()
  await expect.element(rowCheckbox(screen, /Blue Lamp/)).toBeChecked()
  expect(selection).toEqual({ p1: true, p3: true, p5: true })
  expect(selectAll).toEqual(["filtered"])

  await header.click()
  await expect.element(header).not.toBeChecked()
  expect(selection).toEqual({})
  expect(selectAll).toEqual(["filtered", null])
})

test("with the all scope the header checkbox also selects rows the filter hides", async () => {
  let selection: RowSelectionState = {}
  const screen = await render(
    <ControlledGrid
      onSelection={(next) => (selection = next)}
      initialState={{ columnFilters: lampFilter }}
      rowSelectAllScope="all"
    />
  )

  await screen.getByRole("checkbox", { name: "Select all rows" }).click()

  expect(selection).toEqual({
    p1: true,
    p2: true,
    p3: true,
    p4: true,
    p5: true,
  })
})

test("selection is kept by row id through sorting and filtering", async () => {
  const screen = await render(<ControlledGrid />)
  await rowCheckbox(screen, /Quiet Chair/).click()
  await rowCheckbox(screen, /Blue Lamp/).click()

  await screen.rerender(
    <ControlledGrid state={{ sorting: [{ id: "price", desc: true }] }} />
  )
  const rows = screen.getByRole("row").elements().slice(1)
  expect(rows.map((row) => row.getAttribute("aria-selected"))).toEqual([
    "false", // Oak Desk 300
    "true", // Quiet Chair 120
    "false", // Green Lamp 40
    "false", // Red Lamp 30
    "true", // Blue Lamp 25
  ])

  await screen.rerender(
    <ControlledGrid state={{ columnFilters: lampFilter }} />
  )
  await expect
    .element(screen.getByRole("row", { name: /Quiet Chair/ }))
    .not.toBeInTheDocument()
  await expect.element(rowCheckbox(screen, /Blue Lamp/)).toBeChecked()

  await screen.rerender(<ControlledGrid state={{ columnFilters: [] }} />)
  await expect.element(rowCheckbox(screen, /Quiet Chair/)).toBeChecked()
  await expect.element(rowCheckbox(screen, /Blue Lamp/)).toBeChecked()
})

test("selection set from outside shows in the grid and the header is mixed", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      enableRowSelection
      state={{ rowSelection: { p4: true } }}
      style={{ height: 400, width: 600 }}
    />
  )

  await expect
    .element(screen.getByRole("row", { name: /Oak Desk/ }))
    .toHaveAttribute("aria-selected", "true")
  await expect
    .element(screen.getByRole("checkbox", { name: "Select all rows" }))
    .toHaveAttribute("aria-checked", "mixed")
})

test("grids without row selection have no checkboxes or selection state", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      style={{ height: 400, width: 600 }}
    />
  )

  await expect
    .element(screen.getByRole("row", { name: /Oak Desk/ }))
    .not.toHaveAttribute("aria-selected")
  expect(screen.getByRole("checkbox").elements()).toHaveLength(0)
  await expect
    .element(screen.getByRole("grid"))
    .not.toHaveAttribute("aria-multiselectable")
})

function HeadlessGrid() {
  const grid = useDataGrid({
    data: products,
    columns: [createRowSelectionColumn<Product>(), ...columns],
    getRowId: (product) => product.id,
    enableRowSelection: true,
    initialState: { columnFilters: lampFilter },
  })
  return (
    <>
      <DataGridRoot grid={grid} aria-label="Products" style={{ height: 400 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <output aria-label="Selection model">
        {JSON.stringify(grid.getRowSelectionModel())}
      </output>
    </>
  )
}

test("the selection model reads as all matching the filter minus exclusions", async () => {
  const screen = await render(<HeadlessGrid />)
  const model = screen.getByRole("status", { name: "Selection model" })

  await screen
    .getByRole("checkbox", { name: "Select all matching rows" })
    .click()
  await expect
    .element(model)
    .toHaveTextContent('{"kind":"filtered","exceptRowIds":[]}')

  await rowCheckbox(screen, /Blue Lamp/).click()
  await expect
    .element(model)
    .toHaveTextContent('{"kind":"filtered","exceptRowIds":["p3"]}')
  await expect
    .element(screen.getByRole("checkbox", { name: "Select all matching rows" }))
    .toHaveAttribute("aria-checked", "mixed")

  await rowCheckbox(screen, /Red Lamp/).click()
  await rowCheckbox(screen, /Green Lamp/).click()
  await expect.element(model).toHaveTextContent('{"kind":"rows","rowIds":[]}')
})

test("picking rows one by one gives a model of row ids", async () => {
  const screen = await render(<HeadlessGrid />)
  await rowCheckbox(screen, /Green Lamp/).click()
  await expect
    .element(screen.getByRole("status", { name: "Selection model" }))
    .toHaveTextContent('{"kind":"rows","rowIds":["p5"]}')
})

const renderPickedRow = (row: GridRow<Product>) => (
  <DataGridRow row={row} data-state={row.getIsSelected() ? "picked" : "idle"} />
)

test("a custom row slot re-renders when its row's selection changes", async () => {
  function SlotGrid() {
    const grid = useDataGrid({
      data: products,
      columns: [createRowSelectionColumn<Product>(), ...columns],
      getRowId: (product) => product.id,
      enableRowSelection: true,
    })
    return (
      <DataGridRoot grid={grid} aria-label="Products" style={{ height: 400 }}>
        <DataGridHeader />
        <DataGridBody<Product>>{renderPickedRow}</DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(<SlotGrid />)

  await rowCheckbox(screen, /Oak Desk/).click()

  await expect
    .element(screen.getByRole("row", { name: /Oak Desk/ }))
    .toHaveAttribute("data-state", "picked")
})
