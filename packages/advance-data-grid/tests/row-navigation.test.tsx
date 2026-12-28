import "./host-theme.css"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
  type DataGridProps,
} from "@prt-ts/advance-data-grid"
import { expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Item {
  id: string
  name: string
  kind: string
  price: number
}

const items: Item[] = [
  { id: "a", name: "Lamp", kind: "Light", price: 30 },
  { id: "b", name: "Chair", kind: "Seat", price: 120 },
  { id: "c", name: "Stool", kind: "Seat", price: 45 },
]
const columns: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name", size: 160 },
  { accessorKey: "kind", header: "Kind", size: 160 },
  { accessorKey: "price", header: "Price", dataType: "number", size: 120 },
]

type Activate = NonNullable<DataGridOptions<Item>["onRowActivate"]>

function setup(props: Partial<DataGridProps<Item>> = {}) {
  const opened: string[] = []
  const onRowActivate = vi.fn<Activate>((row) => opened.push(row.original.id))
  const element = (more: Partial<DataGridProps<Item>> = {}) => (
    <DataGrid
      aria-label="Items"
      data={items}
      columns={columns}
      getRowId={(item) => item.id}
      navigationMode="row"
      onRowActivate={onRowActivate}
      style={{ height: 320, width: 640 }}
      {...props}
      {...more}
    />
  )
  return { opened, onRowActivate, element }
}

const cell = (name: string) => page.getByRole("gridcell", { name, exact: true })
const row = (name: RegExp) => page.getByRole("row", { name })
const outlineOf = (name: RegExp) =>
  row(name).element().querySelector('[data-slot="data-grid-row-focus"]')!
const selectedCells = () =>
  document.querySelectorAll('[role="gridcell"][aria-selected="true"]').length

test("a click anywhere on a row opens it, and outlines the row instead of a cell", async () => {
  const { opened, element } = setup()
  await render(element())
  await cell("120").click()
  expect(opened).toEqual(["b"])
  await expect.element(cell("120")).toHaveFocus()
  expect(getComputedStyle(cell("120").element()).outlineStyle).toBe("none")
  expect(getComputedStyle(outlineOf(/Chair/)).display).toBe("block")
  expect(getComputedStyle(outlineOf(/Lamp/)).display).toBe("none")
  expect(getComputedStyle(row(/Chair/).element()).cursor).toBe("pointer")
  await row(/Lamp/).click({ position: { x: 600, y: 10 } })
  expect(opened).toEqual(["b", "a"])
})

test("the arrow keys move between rows and Enter opens the one with the focus", async () => {
  const { opened, onRowActivate, element } = setup()
  await render(element())
  await cell("Lamp").click()
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}")
  expect(opened).toEqual(["a", "c"])
  await expect.element(cell("Stool")).toHaveFocus()
  await userEvent.keyboard("{Control>}{Enter}{/Control}")
  expect(onRowActivate.mock.lastCall?.[1].ctrlKey).toBe(true)
  expect(opened).toEqual(["a", "c", "c"])
})

test("Enter held down opens the row once", async () => {
  const { opened, element } = setup()
  await render(element())
  await cell("Chair").click()
  for (const repeat of [false, true, true]) {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        repeat,
        bubbles: true,
        cancelable: true,
      })
    )
  }
  expect(opened).toEqual(["b", "b"])
})

for (const editMode of ["cell", "row"] as const) {
  test(`turning row navigation on drops an open edit (${editMode})`, async () => {
    const onEditTransaction = vi.fn()
    const { element } = setup({
      navigationMode: undefined,
      editMode,
      defaultColumn: { editable: true },
      onEditTransaction,
    })
    const screen = await render(element())
    await cell("Stool").dblClick()
    await userEvent.keyboard("Bench")
    await screen.rerender(element({ navigationMode: "row" }))
    await expect.element(page.getByRole("textbox")).not.toBeInTheDocument()
    await expect.element(cell("Stool")).toBeVisible()
    expect(onEditTransaction).not.toHaveBeenCalled()
    await screen.rerender(element())
    await expect.element(page.getByRole("textbox")).not.toBeInTheDocument()
  })
}

test("copy takes one row, also when several were in a Cell Range before", async () => {
  const { element } = setup({ navigationMode: undefined })
  const screen = await render(element())
  await cell("Lamp").click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
  await screen.rerender(element({ navigationMode: "row" }))
  await expect.poll(selectedCells).toBe(0)
  expect(clipboard("copy").text).toBe("Lamp\tLight\t30")
})

test("a double-click opens the row once", async () => {
  const { opened, element } = setup()
  await render(element())
  await cell("Chair").dblClick()
  expect(opened).toEqual(["b"])
})

test("controls in a row keep their clicks and keys", async () => {
  const pressed = vi.fn()
  const { opened, element } = setup({
    columns: withAction(pressed),
  })
  await render(element())
  const buy = row(/Chair/).getByRole("button", { name: "Buy" })
  await buy.click()
  expect(pressed).toHaveBeenCalledTimes(1)
  await userEvent.keyboard("{Enter}")
  expect(pressed).toHaveBeenCalledTimes(2)
  expect(opened).toEqual([])
})

test("selecting text in a row doesn't open it", async () => {
  const { opened, element } = setup()
  await render(element())
  const target = cell("Chair").element()
  target.addEventListener("mouseup", () =>
    getSelection()!.selectAllChildren(target)
  )
  await cell("Chair").click()
  expect(String(getSelection())).toBe("Chair")
  expect(opened).toEqual([])
  getSelection()!.removeAllRanges()
  await cell("Lamp").click()
  expect(opened).toEqual(["a"])
})

test("checkboxes tick without opening, also by a near miss, and Space ticks from any cell", async () => {
  const { opened, element } = setup({ enableRowSelection: true })
  await render(element())
  const chair = row(/Chair/)
  const box = chair.getByRole("checkbox")
  await box.click()
  await expect.element(chair).toHaveAttribute("aria-selected", "true")
  await chair
    .getByRole("gridcell")
    .first()
    .click({ position: { x: 2, y: 2 } })
  expect(opened).toEqual([])
  await cell("Lamp").click()
  await userEvent.keyboard(" ")
  await expect.element(row(/Lamp/)).toHaveAttribute("aria-selected", "true")
  expect(opened).toEqual(["a"])
})

test("clicks and Enter open and close Group Rows, and never reach the host", async () => {
  const { opened, element } = setup({
    initialState: { grouping: ["kind"] },
  })
  await render(element())
  const seat = page.getByRole("row", { name: /Seat/ }).first()
  await expect.element(seat).toHaveAttribute("aria-expanded", "false")
  await seat.click({ position: { x: 620, y: 10 } })
  await expect.element(seat).toHaveAttribute("aria-expanded", "true")
  await seat
    .getByRole("gridcell")
    .first()
    .click({ position: { x: 150, y: 8 } })
  await expect.element(seat).toHaveAttribute("aria-expanded", "false")
  await userEvent.keyboard("{Enter}")
  await expect.element(seat).toHaveAttribute("aria-expanded", "true")
  await userEvent.keyboard("{ArrowLeft}")
  await expect.element(seat).toHaveAttribute("aria-expanded", "false")
  expect(opened).toEqual([])
})

const withAction = (pressed: () => void): DataGridColumnDef<Item>[] => [
  ...columns,
  {
    id: "action",
    header: "Action",
    cell: () => <button onClick={pressed}>Buy</button>,
  },
]
const outlined = (element: Element) =>
  getComputedStyle(element).outlineStyle !== "none"

test("Right goes into the row, the keys stay among its cells, and Escape comes back out", async () => {
  const pressed = vi.fn()
  const { opened, element } = setup({ columns: withAction(pressed) })
  await render(element())
  await cell("Chair").click()
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => outlined(cell("Chair").element())).toBe(true)
  expect(outlineOf(/Chair/)).toBeNull()
  await userEvent.keyboard("{ArrowRight}")
  await expect.element(cell("Seat").nth(0)).toHaveFocus()
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}{PageDown}")
  await expect.element(cell("Seat").nth(0)).toHaveFocus()
  // Enter opens the row from a plain cell, and presses the button of the last one
  await userEvent.keyboard("{Enter}")
  expect(opened).toEqual(["b", "b"])
  await userEvent.keyboard("{End}{Enter}")
  expect(pressed).toHaveBeenCalledTimes(1)
  expect(opened).toEqual(["b", "b"])
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => outlineOf(/Chair/)).not.toBeNull()
  expect(outlined(document.activeElement!)).toBe(false)
  await userEvent.keyboard("{ArrowDown}{Enter}")
  expect(opened).toEqual(["b", "b", "c"])
})

test("Enter in the row also presses a button kept out of the tab order, and a link with its Ctrl key", async () => {
  const pressed = vi.fn()
  const followed: boolean[] = []
  const { opened, element } = setup({
    columns: [
      ...columns,
      {
        id: "edit",
        header: "Edit",
        cell: () => (
          <button tabIndex={-1} onClick={pressed}>
            Edit
          </button>
        ),
      },
      {
        id: "link",
        header: "Link",
        cell: () => (
          <a
            href="#item"
            onClick={(event) => {
              event.preventDefault()
              followed.push(event.ctrlKey)
            }}
          >
            Page
          </a>
        ),
      },
    ],
  })
  await render(element())
  await cell("120").click()
  await userEvent.keyboard("{ArrowRight}{ArrowRight}{Enter}")
  expect(pressed).toHaveBeenCalledTimes(1)
  await userEvent.keyboard("{ArrowRight}{Control>}{Enter}{/Control}")
  expect(followed).toEqual([true])
  expect(opened).toEqual(["b"])
})

test("a click, or leaving the Grid, goes back to whole rows", async () => {
  const { element } = setup()
  await render(
    <>
      {element()}
      <button>After</button>
    </>
  )
  await cell("Lamp").click()
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => outlineOf(/Lamp/)).toBeNull()
  await cell("Lamp").click()
  await expect.poll(() => outlineOf(/Lamp/)).not.toBeNull()
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => outlineOf(/Lamp/)).toBeNull()
  await userEvent.keyboard("{Tab}")
  await expect
    .element(page.getByRole("button", { name: "After" }))
    .toHaveFocus()
  await expect.poll(() => outlineOf(/Lamp/)).not.toBeNull()
})

test("Right opens a Detail Row from any cell, and clicks inside it are its own", async () => {
  const { opened, element } = setup({
    renderDetailRow: ({ row }) => <p>Details of {row.original.name}</p>,
  })
  await render(element())
  await cell("120").click()
  await userEvent.keyboard("{ArrowRight}")
  const details = page.getByText("Details of Chair")
  await expect.element(details).toBeVisible()
  // nothing in it takes the focus, so Right goes on into the row
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => outlined(cell("120").element())).toBe(true)
  await details.click()
  expect(opened).toEqual(["b"])
})

test("rows can't be edited, and no cells are selected", async () => {
  const onEditTransaction = vi.fn()
  const { element } = setup({
    defaultColumn: { editable: true },
    enableFillHandle: true,
    enableColumnSelection: true,
    onEditTransaction,
  })
  await render(element())
  await cell("Lamp").click()
  await userEvent.keyboard("x{F2}{Delete}{Shift>}{ArrowDown}{/Shift}")
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}")
  await cell("Lamp").dblClick()
  await expect.element(page.getByRole("textbox")).not.toBeInTheDocument()
  expect(selectedCells()).toBe(0)
  expect(
    document.querySelector('[data-slot="data-grid-fill-handle"]')
  ).toBeNull()
  expect(onEditTransaction).not.toHaveBeenCalled()
})

function clipboard(type: "copy" | "paste", text = "") {
  const clipboardData = new DataTransfer()
  if (text) clipboardData.setData("text/plain", text)
  const event = new ClipboardEvent(type, {
    clipboardData,
    bubbles: true,
    cancelable: true,
  })
  document.activeElement!.dispatchEvent(event)
  return { text: clipboardData.getData("text/plain"), event }
}

test("copy takes the whole row, or the text the user selected", async () => {
  const onPasteRejected = vi.fn()
  const { element } = setup({ enableRowSelection: true, onPasteRejected })
  await render(element())
  await cell("Chair").click()
  expect(clipboard("copy").text).toBe("Chair\tSeat\t120")
  expect(clipboard("paste", "Sofa").event.defaultPrevented).toBe(false)
  expect(onPasteRejected).not.toHaveBeenCalled()
  getSelection()!.selectAllChildren(cell("Chair").element())
  expect(clipboard("copy").event.defaultPrevented).toBe(false)
  getSelection()!.removeAllRanges()
})

test("without onRowActivate a click only takes the focus, and Enter goes into the row", async () => {
  const { element } = setup({ onRowActivate: undefined })
  await render(element())
  await cell("Chair").click()
  await userEvent.keyboard("{Enter}")
  await expect.element(cell("Chair")).toHaveFocus()
  expect(getComputedStyle(row(/Chair/).element()).cursor).not.toBe("pointer")
  await expect.poll(() => outlined(cell("Chair").element())).toBe(true)
})

test("cells work as before by default, and again when row navigation is turned off", async () => {
  const { opened, element } = setup({ navigationMode: undefined })
  const screen = await render(element())
  const works = async () => {
    await cell("Lamp").click()
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")
    expect(selectedCells()).toBe(2)
    expect(opened).toEqual([])
    expect(document.querySelector('[data-slot="data-grid-row-focus"]')).toBe(
      null
    )
  }
  await works()
  await screen.rerender(element({ navigationMode: "row" }))
  await expect.poll(selectedCells).toBe(0)
  await screen.rerender(element())
  await works()
})

test("users switch between cells and rows in the Properties panel, and it is saved with the layout", async () => {
  const onLayoutChange = vi.fn()
  const { opened, element } = setup({
    navigationMode: undefined,
    sidePanel: { panels: ["properties"], defaultOpenPanel: "properties" },
    defaultColumn: { editable: true },
    onLayoutChange,
  })
  await render(element())
  const panel = page.getByRole("region", { name: "Properties" })
  const navigate = panel.getByRole("combobox", { name: "Navigate by" })
  const editBy = panel.getByRole("combobox", { name: "Edit by" })
  await expect.element(navigate).toHaveValue("cell")
  await cell("Chair").dblClick()
  await expect.element(navigate).toBeDisabled()
  await userEvent.keyboard("{Escape}")
  expect(opened).toEqual([])

  await navigate.selectOptions("row")
  await expect.element(editBy).not.toBeInTheDocument()
  await cell("Chair").click()
  expect(opened).toEqual(["b"])
  await expect
    .poll(() => JSON.stringify(onLayoutChange.mock.lastCall))
    .toContain('"navigationMode":"row"')

  await panel.getByRole("button", { name: "Reset properties" }).click()
  await expect.element(navigate).toHaveValue("cell")
  await expect.element(editBy).toBeVisible()
  await cell("Lamp").click()
  expect(opened).toEqual(["b"])
})

test("Help and the Properties panel talk about rows", async () => {
  const { element } = setup({
    sidePanel: { panels: ["properties"], defaultOpenPanel: "properties" },
    defaultColumn: { editable: true },
  })
  await render(element())
  await expect.element(page.getByText("Highlight current row")).toBeVisible()
  await expect.element(page.getByText("Fill handle")).not.toBeInTheDocument()
  await page.getByRole("button", { name: "Help", exact: true }).click()
  const help = page.getByRole("dialog", { name: "Help", exact: true })
  await expect
    .element(help.getByText(/Click a row to open its item/))
    .toBeVisible()
  await expect
    .element(help.getByRole("button", { name: "Edit and undo" }))
    .not.toBeInTheDocument()
})
