import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { expect, onTestFinished, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  city: string
  name: string
  units: number
}

const sales: Sale[] = ["North", "South", "West"].flatMap((region) =>
  ["A", "B"].flatMap((city) =>
    Array.from({ length: 30 }, (_, i) => ({
      id: `${region}-${city}-${i}`,
      region,
      city: `${region} ${city}`,
      name: `${region} ${city} ${i}`,
      units: i,
    }))
  )
)

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "city", header: "City" },
  { accessorKey: "name", header: "Name", size: 220 },
  { accessorKey: "units", header: "Units", dataType: "number", editable: true },
]

const rowHeight = 40
const headerHeight = 40
const base = {
  "aria-label": "Sales",
  data: sales,
  columns,
  getRowId: (sale: Sale) => sale.id,
  rowHeight,
  headerHeight,
  animate: false,
  style: { height: 480, width: 800 },
  initialState: { grouping: ["region", "city"], expanded: true as const },
}

interface Node {
  id: string
  name: string
  children?: Node[]
}
const nodes: Node[] = ["src", "docs"].map((name) => ({
  id: name,
  name,
  children: Array.from({ length: 30 }, (_, i) => ({
    id: `${name}/${i}`,
    name: `${name}/${i}`,
  })),
}))

type Screen = Awaited<ReturnType<typeof render>>
const gridOf = (screen: Screen) =>
  screen.container.querySelector<HTMLElement>('[data-slot="data-grid"]')!

async function scrollTo(screen: Screen, top: number) {
  const grid = gridOf(screen)
  await expect
    .poll(() => {
      grid.scrollTop = top
      return grid.scrollTop
    })
    .toBe(top)
  await new Promise((resolve) => setTimeout(resolve, 250))
}

/** The rows a user sees, from the top: their text and distance from the header. */
function seen(screen: Screen, count: number) {
  const grid = gridOf(screen)
  const box = grid.getBoundingClientRect()
  const rows: string[] = []
  for (let i = 0; i < count; i++) {
    const row = document
      .elementFromPoint(
        box.left + 150,
        box.top + grid.clientTop + headerHeight + i * rowHeight + rowHeight / 2
      )
      ?.closest('[role="row"]')
    rows.push(row?.textContent ?? "")
  }
  return rows
}
const topOf = (screen: Screen, name: RegExp) =>
  Math.round(
    screen.getByRole("row", { name }).element().getBoundingClientRect().top -
      gridOf(screen).getBoundingClientRect().top -
      gridOf(screen).clientTop -
      headerHeight
  )

for (const groupLayout of ["columns", "tree"] as const) {
  test(`open groups stay at the top while their rows scroll (${groupLayout})`, async () => {
    const screen = await render(
      <DataGrid {...base} groupLayout={groupLayout} />
    )
    await scrollTo(screen, 20 * rowHeight)
    expect(seen(screen, 3)).toEqual([
      expect.stringContaining("North (60)"),
      expect.stringContaining("North A (30)"),
      expect.stringContaining("North A 20"),
    ])

    // far past the rows drawn first: the next group of the same parent took its place
    await scrollTo(screen, 50 * rowHeight)
    expect(seen(screen, 3)).toEqual([
      expect.stringContaining("North (60)"),
      expect.stringContaining("North B (30)"),
      expect.stringContaining("North B 19"),
    ])
  })
}

test("the next group pushes the one at the top away", async () => {
  const screen = await render(<DataGrid {...base} groupLayout="tree" />)
  // North and its 62 rows end at 63 rows
  await scrollTo(screen, 62.5 * rowHeight)
  expect(topOf(screen, /North \(60\)/)).toBe(-rowHeight / 2)
  expect(topOf(screen, /South \(60\)/)).toBe(rowHeight / 2)
  await scrollTo(screen, 64 * rowHeight)
  expect(seen(screen, 2)).toEqual([
    expect.stringContaining("South (60)"),
    expect.stringContaining("South A (30)"),
  ])
})

test("parents in Tree Data stay at the top", async () => {
  const screen = await render(
    <DataGrid
      {...base}
      data={nodes}
      columns={[{ accessorKey: "name", header: "Name", size: 600 }]}
      getRowId={(node: Node) => node.id}
      getSubRows={(node: Node) => node.children}
      initialState={{ expanded: true }}
    />
  )
  await scrollTo(screen, 10 * rowHeight)
  expect(seen(screen, 2)).toEqual(["src", "src/10"])
  await scrollTo(screen, 40 * rowHeight)
  expect(seen(screen, 2)).toEqual(["docs", "docs/9"])
})

test("closing a group held at the top keeps it under the pointer", async () => {
  const screen = await render(<DataGrid {...base} groupLayout="tree" />)
  await scrollTo(screen, 85 * rowHeight)
  expect(topOf(screen, /South A \(30\)/)).toBe(rowHeight)
  const toggle = screen
    .getByRole("row", { name: /South A \(30\)/ })
    .getByRole("button")
  const button = toggle.element()
  await userEvent.click(toggle)
  await expect.poll(() => seen(screen, 3)[2]).toContain("South B (30)")
  expect(topOf(screen, /South A \(30\)/)).toBe(rowHeight)
  // the same element, so focus stays
  expect(toggle.element()).toBe(button)
  await userEvent.click(toggle)
  await expect.poll(() => seen(screen, 3)[2]).toContain("South A 0")
  expect(toggle.element()).toBe(button)
})

test("keyboard moves never leave the Focused Cell under the groups at the top", async () => {
  const screen = await render(<DataGrid {...base} groupLayout="tree" />)
  await scrollTo(screen, 20 * rowHeight)
  await userEvent.click(screen.getByRole("gridcell", { name: "North A 21" }))
  for (let i = 0; i < 6; i++) await userEvent.keyboard("{ArrowUp}")
  await expect
    .poll(() => document.activeElement?.textContent)
    .toBe("North A 15")
  await expect.poll(() => topOf(screen, /North A 15/)).toBe(2 * rowHeight)

  // on to the group's own row, which is in view already
  const { scrollTop } = gridOf(screen)
  await userEvent.click(
    screen
      .getByRole("row", { name: /North A \(30\)/ })
      .getByRole("gridcell")
      .first(),
    { position: { x: 200, y: 20 } }
  )
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(gridOf(screen).scrollTop).toBe(scrollTop)
  await userEvent.keyboard("{ArrowDown}")
  await expect.poll(() => topOf(screen, /North A 0/)).toBe(2 * rowHeight)
})

test("a row being edited stays under its groups", async () => {
  const screen = await render(<DataGrid {...base} groupLayout="tree" />)
  await userEvent.dblClick(
    screen
      .getByRole("row", { name: /North A 3/ })
      .getByRole("gridcell")
      .last()
  )
  await expect.element(screen.getByRole("textbox")).toBeVisible()
  await scrollTo(screen, 15 * rowHeight)
  expect(topOf(screen, /North \(60\)/)).toBe(0)
  expect(topOf(screen, /North A \(30\)/)).toBe(rowHeight)
  expect(topOf(screen, /North A 3/)).toBe(2 * rowHeight)
})

test("rows that measure their height hold their groups too", async () => {
  const screen = await render(
    <DataGrid {...base} rowHeight="auto" groupLayout="tree" />
  )
  await scrollTo(screen, 900)
  expect(topOf(screen, /North \(60\)/)).toBe(0)
  const outer = screen
    .getByRole("row", { name: /North \(60\)/ })
    .element()
    .getBoundingClientRect()
  expect(topOf(screen, /North A \(30\)/)).toBe(Math.round(outer.height))
})

test("a low Grid holds only the groups that leave room for rows", async () => {
  const screen = await render(
    <DataGrid
      {...base}
      groupLayout="tree"
      style={{ height: 200, width: 800 }}
    />
  )
  await scrollTo(screen, 20 * rowHeight)
  expect(seen(screen, 2)).toEqual([
    expect.stringContaining("North (60)"),
    expect.stringContaining("North A 19"),
  ])
})

test("stickyGroups turns it off, and the user's choice comes first", async () => {
  const screen = await render(
    <DataGrid {...base} groupLayout="tree" stickyGroups={false} />
  )
  await scrollTo(screen, 20 * rowHeight)
  expect(seen(screen, 1)[0]).toContain("North A 18")

  await screen.rerender(
    <DataGrid
      {...base}
      key="chosen"
      groupLayout="tree"
      stickyGroups={false}
      initialState={{
        ...base.initialState,
        properties: { stickyGroups: true },
      }}
    />
  )
  await scrollTo(screen, 20 * rowHeight)
  expect(seen(screen, 1)[0]).toContain("North (60)")
})

test("the Properties panel has a switch for it while rows have levels", async () => {
  await page.viewport(1200, 800)
  onTestFinished(() => page.viewport(414, 896))
  const onPropertiesChange = vi.fn()
  const props = {
    ...base,
    onPropertiesChange,
    sidePanel: {
      panels: ["properties" as const],
      defaultOpenPanel: "properties" as const,
    },
  }
  const screen = await render(<DataGrid {...props} />)
  const toggle = screen.getByRole("switch", {
    name: "Keep open groups in view",
  })
  await expect.element(toggle).toBeChecked()
  await toggle.click()
  await expect.element(toggle).not.toBeChecked()
  expect(onPropertiesChange).toHaveBeenCalledOnce()

  await screen.rerender(<DataGrid {...props} key="flat" initialState={{}} />)
  await expect
    .element(screen.getByRole("switch", { name: "Row numbers" }))
    .toBeVisible()
  await expect.element(toggle).not.toBeInTheDocument()
})

test("dragging a selection up goes past the groups at the top", async () => {
  const screen = await render(
    <DataGrid {...base} groupLayout="tree" enableCellSelection />
  )
  await scrollTo(screen, 20 * rowHeight)
  const grid = gridOf(screen)
  const box = grid.getBoundingClientRect()
  const at = (y: number) => ({
    bubbles: true,
    button: 0,
    buttons: 1,
    clientX: box.left + 150,
    clientY: box.top + grid.clientTop + headerHeight + y,
  })
  const under = (y: number) =>
    document.elementFromPoint(at(y).clientX, at(y).clientY)!
  under(100).dispatchEvent(new MouseEvent("mousedown", at(100)))
  // over the group's row at the top: scrolls up instead of jumping to the group
  under(60).dispatchEvent(new MouseEvent("mousemove", at(60)))
  await expect.poll(() => grid.scrollTop).toBeLessThan(17 * rowHeight)
  document.dispatchEvent(new MouseEvent("mouseup", at(60)))
  await new Promise((resolve) => setTimeout(resolve, 250))
  const selected = [
    ...grid.querySelectorAll('[role="gridcell"][aria-selected="true"]'),
  ].map((cell) => cell.textContent)
  expect(selected.length).toBeGreaterThan(2)
  expect(selected.every((text) => /^North A \d+$/.test(text))).toBe(true)
})

test("a selection passes over a group at the top, also when it ends there", async () => {
  const screen = await render(
    <DataGrid {...base} groupLayout="tree" enableCellSelection />
  )
  await scrollTo(screen, 20 * rowHeight)
  const cellOf = (name: RegExp) =>
    screen.getByRole("row", { name }).getByRole("gridcell").first().element()
  const selected = () =>
    [
      ...gridOf(screen).querySelectorAll(
        '[role="gridcell"][aria-selected="true"]'
      ),
    ].map((cell) => cell.textContent)
  const send = (cell: Element, type: string) =>
    cell.dispatchEvent(
      new MouseEvent(type, { bubbles: true, button: 0, buttons: 1 })
    )
  send(cellOf(/North A 22/), "mousedown")
  send(cellOf(/North A 21/), "mouseover")
  send(cellOf(/North A \(30\)/), "mouseover")
  document.dispatchEvent(new MouseEvent("mouseup"))
  await expect.poll(selected).toEqual(["North A 21", "North A 22"])
})

test("next to a group being pushed away, a drag reads the rows under it", async () => {
  const screen = await render(
    <DataGrid
      {...base}
      enableCellSelection
      data={[
        ...nodes.slice(0, 1),
        { id: "last", name: "last" },
        ...nodes[1]!.children!,
      ]}
      columns={[{ accessorKey: "name", header: "Name", size: 600 }]}
      getRowId={(node: Node) => node.id}
      getSubRows={(node: Node) => node.children}
      initialState={{ expanded: true }}
    />
  )
  // half of "src" is still in view, then "last"
  await scrollTo(screen, 30.5 * rowHeight)
  const grid = gridOf(screen)
  const box = grid.getBoundingClientRect()
  const at = (y: number) => ({
    bubbles: true,
    button: 0,
    buttons: 1,
    clientX: box.left + 150,
    clientY: box.top + grid.clientTop + headerHeight + y,
  })
  const under = (y: number) =>
    document.elementFromPoint(at(y).clientX, at(y).clientY)!
  under(100).dispatchEvent(new MouseEvent("mousedown", at(100)))
  expect(under(30).textContent).toBe("last")
  under(30).dispatchEvent(new MouseEvent("mousemove", at(30)))
  await new Promise((resolve) => setTimeout(resolve, 150))
  document.dispatchEvent(new MouseEvent("mouseup", at(30)))
  expect(grid.scrollTop).toBe(30.5 * rowHeight)
})
