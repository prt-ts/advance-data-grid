import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  DataGridTitle,
  DataGridToolbar,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import type { ComponentProps } from "react"
import { beforeEach, expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Sale {
  id: string
  region: string
  units: number
}

const sales: Sale[] = [
  { id: "1", region: "North", units: 3 },
  { id: "2", region: "South", units: 5 },
  { id: "3", region: "North", units: 2 },
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", editable: true },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

beforeEach(() => page.viewport(1200, 900))

const sale = (props: Partial<ComponentProps<typeof DataGrid<Sale>>> = {}) => (
  <DataGrid
    data={sales}
    columns={columns}
    getRowId={(sale) => sale.id}
    editOwnership="uncontrolled"
    style={{ height: 400, width: 1000 }}
    {...props}
  />
)
const bar = () =>
  document.querySelector<HTMLElement>("[data-slot=data-grid-toolbar]")
const search = () => page.getByRole("searchbox")
const box = (text: string) =>
  page.getByText(text, { exact: true }).element().getBoundingClientRect()

test("a title and description take the start of the bar, and the title names the Grid", async () => {
  await render(
    sale({ title: "Sales", description: "This year", quickSearch: true })
  )
  await expect.element(page.getByRole("grid", { name: "Sales" })).toBeVisible()
  expect(box("This year").top).toBeGreaterThanOrEqual(box("Sales").bottom)
  expect(box("Sales").left).toBeLessThan(
    search().element().getBoundingClientRect().left
  )
  expect(document.querySelector("[data-slot=data-grid-group-panel]")).toBeNull()
})

test("a title made of elements names the Grid; an aria-label still wins", async () => {
  const { rerender } = await render(sale({ title: <h2>Sales</h2> }))
  await expect.element(page.getByRole("grid", { name: "Sales" })).toBeVisible()
  await expect
    .element(page.getByRole("heading", { name: "Sales" }))
    .toBeVisible()
  await rerender(sale({ title: <h2>Sales</h2>, "aria-label": "All sales" }))
  await expect
    .element(page.getByRole("grid", { name: "All sales" }))
    .toBeVisible()
})

test("a title function follows the rows shown", async () => {
  await render(
    sale({
      title: "Sales",
      description: ({ rows }) => `${rows?.shown} of ${rows?.total}`,
      quickSearch: true,
    })
  )
  await expect.element(page.getByText("3 of 3")).toBeVisible()
  await search().fill("North")
  await expect.element(page.getByText("2 of 3")).toBeVisible()
})

test("with a title, the Group Panel gets its own line; without one it stays at the start", async () => {
  const hint = "Drag a column header here to group rows"
  const { rerender } = await render(
    sale({ title: "Sales", groupPanel: true, quickSearch: true })
  )
  await expect.element(page.getByText(hint)).toBeVisible()
  const searchBox = () => search().element().getBoundingClientRect()
  expect(box(hint).top).toBeGreaterThanOrEqual(searchBox().bottom)
  await rerender(
    sale({ "aria-label": "Sales", groupPanel: true, quickSearch: true })
  )
  await expect.poll(() => box(hint).top).toBeLessThan(searchBox().bottom)
})

test("a toolbar function places the pieces itself, without their props, and follows edits", async () => {
  await render(
    sale({
      title: "Sales",
      commitMode: "batch",
      toolbar: ({ grid, parts }) => (
        <>
          {parts.quickSearch}
          <output>{grid.getDraftChanges().length} changed</output>
          {parts.undoRedo}
          {parts.exportMenu}
          {parts.title}
        </>
      ),
    })
  )
  await expect.element(search()).toBeVisible()
  await expect.element(page.getByRole("button", { name: "Undo" })).toBeVisible()
  await expect
    .element(page.getByRole("button", { name: /export/i }))
    .toBeVisible()
  // not placed, so not shown
  await expect
    .element(page.getByRole("button", { name: "Discard" }))
    .not.toBeInTheDocument()
  expect(search().element().getBoundingClientRect().left).toBeLessThan(
    box("Sales").left
  )

  await expect.element(page.getByText("0 changed")).toBeVisible()
  await page.getByRole("gridcell", { name: "South" }).dblClick()
  await page.getByRole("textbox", { name: "Edit Region" }).fill("East")
  await search().click()
  await expect.element(page.getByText("1 changed")).toBeVisible()
})

test("without a title or controls there is no bar", async () => {
  await render(sale({ "aria-label": "Sales" }))
  await expect.element(page.getByRole("grid", { name: "Sales" })).toBeVisible()
  expect(bar()).toBeNull()
})

test("DataGridTitle works in a layout of your own", async () => {
  function Own() {
    const grid = useDataGrid({ data: sales, columns })
    return (
      <DataGridRoot
        grid={grid}
        aria-labelledby="own-title"
        toolbar={
          <DataGridToolbar>
            <DataGridTitle
              title="Own sales"
              titleId="own-title"
              description={({ rows }) => `${rows?.total} rows`}
            />
          </DataGridToolbar>
        }
      >
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    )
  }
  await render(<Own />)
  await expect
    .element(page.getByRole("grid", { name: "Own sales" }))
    .toBeVisible()
  await expect.element(page.getByText("3 rows")).toBeVisible()
})

test("a title outside the Grid follows the search, though its parent doesn't draw again", async () => {
  function Own() {
    const grid = useDataGrid({ data: sales, columns }, (): unknown => null)
    return (
      <>
        <DataGridTitle
          grid={grid}
          title={({ rows }) => `${rows?.shown} left`}
        />
        <button type="button" onClick={() => grid.setGlobalFilter("North")}>
          Search
        </button>
      </>
    )
  }
  await render(<Own />)
  await expect.element(page.getByText("3 left")).toBeVisible()
  await page.getByRole("button", { name: "Search" }).click()
  await expect.element(page.getByText("2 left")).toBeVisible()
})

test("a title a composed bar leaves out still names the Grid", async () => {
  await render(
    sale({
      title: <b>Sales</b>,
      toolbar: ({ parts }) => parts.quickSearch,
    })
  )
  await expect.element(page.getByRole("grid", { name: "Sales" })).toBeVisible()
  await expect.element(page.getByText("Sales")).not.toBeVisible()
})

test("editActions false keeps the Grid's save buttons out of a composed bar", async () => {
  const own = (editActions?: false) =>
    sale({
      "aria-label": "Sales",
      commitMode: "batch",
      editActions,
      toolbar: ({ parts }) => <>Bar {parts.draftActions}</>,
    })
  const { rerender } = await render(own())
  const actions = () =>
    document.querySelector("[data-slot=data-grid-draft-actions]")
  await expect.poll(actions).not.toBeNull()
  await rerender(own(false))
  await expect.poll(actions).toBeNull()
})

test("a header shows its filter button when pointed at or focused, and while filtered or open", async () => {
  await render(
    <DataGrid
      aria-label="Lamps"
      data={[{ name: "Lamp" }, { name: "Desk" }]}
      columns={[
        { accessorKey: "name", header: "Name", size: 200 },
        { accessorKey: "other", header: "Other", size: 200 },
      ]}
      initialState={{ columnFilters: [] }}
      style={{ height: 300, width: 500 }}
    />
  )
  const header = page.getByRole("columnheader", { name: "Name" })
  const button = header
    .element()
    .querySelector<HTMLElement>('[data-slot="data-grid-header-filter"]')!
  const opacity = () => getComputedStyle(button).opacity
  const away = page.getByRole("gridcell", { name: "Desk" })

  await away.hover()
  await expect.poll(opacity).toBe("0")
  await header.hover()
  await expect.poll(opacity).toBe("1")

  await userEvent.click(button)
  await expect.element(page.getByRole("dialog")).toBeVisible()
  await userEvent.unhover(button)
  await expect.poll(opacity).toBe("1")
  await userEvent.keyboard("{Escape}")
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument()

  await away.click()
  await expect.poll(opacity).toBe("0")
  await userEvent.keyboard("{ArrowUp}{ArrowUp}")
  await expect.element(header).toHaveFocus()
  await expect.poll(opacity).toBe("1")
})

test("the filter button of a filtered column always shows", async () => {
  await render(
    <DataGrid
      aria-label="Lamps"
      data={[{ name: "Lamp" }, { name: "Desk" }]}
      columns={[{ accessorKey: "name", header: "Name", filter: "set" }]}
      initialState={{
        columnFilters: [{ id: "name", value: { values: ["Lamp"] } }],
      }}
      style={{ height: 300, width: 500 }}
    />
  )
  const button = page
    .getByRole("columnheader", { name: "Name" })
    .element()
    .querySelector('[data-slot="data-grid-header-filter"]')!
  expect(button.hasAttribute("data-filtered")).toBe(true)
  expect(getComputedStyle(button).opacity).toBe("1")
})
