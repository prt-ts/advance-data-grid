import {
  DataGrid,
  DataGridBody,
  DataGridHeader,
  DataGridRoot,
  DataGridRow,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { render, renderHook } from "vitest-browser-react"
import { userEvent, type Locator } from "vitest/browser"

interface Note {
  id: string
  title: string
  body: string
  tall?: boolean
}

const notes: Note[] = [
  { id: "n1", title: "Short", body: "Fits on one line", tall: true },
  {
    id: "n2",
    title: "Long",
    body: "This note is long enough that it needs several lines when its column is narrow and wraps text",
  },
  { id: "n3", title: "Last", body: "Also short" },
]

const noteColumns: DataGridColumnDef<Note>[] = [
  { accessorKey: "title", header: "Title", size: 100 },
  { accessorKey: "body", header: "Body", size: 160 },
]

function heightOf(row: Locator) {
  return row.element().getBoundingClientRect().height
}

function topOf(row: Locator) {
  return row.element().getBoundingClientRect().top
}

function bottomOf(row: Locator) {
  return row.element().getBoundingClientRect().bottom
}

test("every row has the fixed row height", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Notes"
      data={notes}
      columns={noteColumns}
      rowHeight={50}
      style={{ height: 300, width: 400 }}
    />
  )
  const first = screen.getByRole("row", { name: /Short/ })
  const last = screen.getByRole("row", { name: /Last/ })
  await expect.element(last).toBeVisible()

  expect(heightOf(first)).toBe(50)
  expect(heightOf(last)).toBe(50)
})

test("a per-row height function sizes each row, and rows stack without gaps", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Notes"
      data={notes}
      columns={noteColumns}
      rowHeight={(row) => (row.original.tall ? 80 : 30)}
      style={{ height: 300, width: 400 }}
    />
  )
  const first = screen.getByRole("row", { name: /Short/ })
  const second = screen.getByRole("row", { name: /Long/ })
  const third = screen.getByRole("row", { name: /Last/ })
  await expect.element(third).toBeVisible()

  expect(heightOf(first)).toBe(80)
  expect(heightOf(second)).toBe(30)
  expect(heightOf(third)).toBe(30)
  expect(topOf(second)).toBe(bottomOf(first))
  expect(topOf(third)).toBe(bottomOf(second))
})

const wrappingColumns: DataGridColumnDef<Note>[] = [
  { accessorKey: "title", header: "Title", size: 100 },
  { accessorKey: "body", header: "Body", size: 160, wrapText: true },
]

test("measured rows grow to fit a wrapping column's text", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Notes"
      data={notes}
      columns={wrappingColumns}
      rowHeight="auto"
      fillWidth={false}
      style={{ height: 300, width: 400 }}
    />
  )
  const first = screen.getByRole("row", { name: /Short/ })
  const second = screen.getByRole("row", { name: /Long/ })
  const third = screen.getByRole("row", { name: /Last/ })
  const longBody = screen.getByRole("gridcell", { name: /^This note is long/ })
  await expect.element(third).toBeVisible()

  await expect.poll(() => heightOf(second)).toBeGreaterThan(60)
  const cell = longBody.element()
  expect(cell.scrollHeight).toBeLessThanOrEqual(cell.clientHeight)
  expect(heightOf(first)).toBe(36)
  expect(heightOf(third)).toBe(36)
  await expect.poll(() => topOf(third)).toBe(bottomOf(second))
  expect(topOf(second)).toBe(bottomOf(first))
})

test("text in a column that does not wrap stays on one line", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Notes"
      data={notes}
      columns={noteColumns}
      rowHeight="auto"
      fillWidth={false}
      style={{ height: 300, width: 400 }}
    />
  )
  const second = screen.getByRole("row", { name: /Long/ })
  await expect.element(second).toBeVisible()
  await new Promise((resolve) => requestAnimationFrame(resolve))

  expect(heightOf(second)).toBe(36)
  const text = screen
    .getByRole("gridcell", { name: /^This note is long/ })
    .element().firstChild as Node
  const range = document.createRange()
  range.selectNodeContents(text)
  expect(range.getClientRects().length).toBe(1)
})

const words =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do".split(" ")
const manyNotes: Note[] = Array.from({ length: 5_000 }, (_, n) => ({
  id: `m${n}`,
  title: `Note ${n + 1}`,
  body: Array.from({ length: (n % 7) * 6 + 1 }, (_, w) => words[w % 10]).join(
    " "
  ),
}))

function nextFrames(count: number) {
  return new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1))
    step(count)
  })
}

test("scrolling up into rows not yet measured moves the content only by the scrolled distance", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Many notes"
      data={manyNotes}
      columns={wrappingColumns}
      rowHeight="auto"
      fillWidth={false}
      style={{ height: 400, width: 400 }}
    />
  )
  const grid = screen.getByRole("grid", { name: "Many notes" })
  const scroller = grid.element() as HTMLElement
  await expect
    .element(grid.getByRole("gridcell", { name: "Note 1" }))
    .toBeVisible()

  scroller.scrollTop = 100_000
  await nextFrames(10)

  for (let step = 0; step < 10; step++) {
    const middle = scroller.getBoundingClientRect().top + 200
    const anchor = grid
      .getByRole("row")
      .elements()
      .find((row) => {
        const { top, bottom } = row.getBoundingClientRect()
        return top <= middle && bottom > middle
      }) as HTMLElement
    const before = anchor.getBoundingClientRect().top
    scroller.scrollTop -= 150
    await nextFrames(10)
    expect(anchor.isConnected).toBe(true)
    expect(anchor.getBoundingClientRect().top - before).toBeCloseTo(150, 0)
  }
})

test("building blocks measure rows and still pass the row element to the consumer's ref", async () => {
  const received: HTMLElement[] = []
  function NotesGrid() {
    const grid = useDataGrid({
      data: notes,
      columns: wrappingColumns,
      getRowId: (note) => note.id,
      fillWidth: false,
    })
    return (
      <DataGridRoot
        grid={grid}
        rowHeight="auto"
        estimatedRowHeight={40}
        aria-label="Notes"
        style={{ height: 300, width: 400 }}
      >
        <DataGridHeader />
        <DataGridBody>
          {(row) => (
            <DataGridRow
              row={row}
              ref={(node) => {
                if (node) received.push(node)
              }}
            />
          )}
        </DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(<NotesGrid />)
  const second = screen.getByRole("row", { name: /Long/ })
  await expect.element(second).toBeVisible()

  await expect.poll(() => heightOf(second)).toBeGreaterThan(60)
  expect(heightOf(screen.getByRole("row", { name: /Short/ }))).toBe(40)
  expect(received).toContain(second.element())
})

test("the headless grid tells the consumer which columns wrap text", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({ data: notes, columns: wrappingColumns })
  )

  expect(result.current.getColumn("body")?.getWrapsText()).toBe(true)
  expect(result.current.getColumn("title")?.getWrapsText()).toBe(false)
})

test("a measured row keeps its height while it is edited, with the long text on one line", async () => {
  const text = `${notes[1]!.body}\nand a second line`
  for (const editMode of ["cell", "row"] as const) {
    const screen = await render(
      <DataGrid
        aria-label="Notes"
        data={[{ id: "n1", title: "Note", body: text }]}
        columns={[
          { accessorKey: "title", header: "Title", size: 100, editable: true },
          {
            accessorKey: "body",
            header: "Body",
            size: 160,
            editable: true,
            cellEditor: "longText",
            // breaks lines whatever the cell does
            cell: ({ getValue }) => (
              <div style={{ whiteSpace: "pre-wrap" }}>
                {getValue() as string}
              </div>
            ),
          },
        ]}
        editMode={editMode}
        editOwnership="uncontrolled"
        rowHeight="auto"
        style={{ height: 300, width: 400 }}
      />
    )
    const row = screen.getByRole("row", { name: /Note/ })
    await expect.element(row).toBeVisible()
    const height = heightOf(row)
    expect(height).toBeGreaterThan(60)

    await row.getByRole("gridcell").nth(1).dblClick()
    const popup = screen.getByRole("dialog")
    await expect.element(popup).toBeVisible()
    expect(heightOf(row)).toBe(height)
    const value = row
      .element()
      .querySelector('[data-slot="data-grid-cell-editor"] > span')!
    expect(value.getBoundingClientRect().height).toBeLessThan(30)

    // saved, it follows its content again
    await userEvent.fill(popup.getByRole("textbox"), "Short")
    await userEvent.keyboard("{Enter}")
    if (editMode === "row") {
      await userEvent.keyboard("{Control>}{Enter}{/Control}")
    }
    await expect.poll(() => heightOf(row)).toBeLessThan(height)
    await screen.unmount()
  }
})
