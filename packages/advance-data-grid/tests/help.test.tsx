import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
} from "@prt-ts/advance-data-grid"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Item {
  id: string
  name: string
}

const items: Item[] = [
  { id: "a", name: "Lamp" },
  { id: "b", name: "Chair" },
]
const columns: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name", size: 200 },
]

const Items = (options: Partial<DataGridOptions<Item>>) => (
  <DataGrid
    aria-label="Items"
    data={items}
    columns={columns}
    getRowId={(item) => item.id}
    sidePanel
    style={{ height: 400, width: 700 }}
    {...options}
  />
)

const help = () => page.getByRole("dialog", { name: "Help", exact: true })
const helpButton = () => page.getByRole("button", { name: "Help", exact: true })
const topic = (name: string) =>
  help().getByRole("button", { name, exact: true })
const lamp = () => page.getByRole("gridcell", { name: "Lamp" })

test("the button at the end of the side panel opens Help, and closing gives focus back", async () => {
  await render(<Items />)
  const icon = helpButton().element().querySelector("svg")
  expect(icon?.getBoundingClientRect().width).toBe(20)
  await helpButton().click()
  await expect.element(help()).toBeVisible()
  await expect
    .element(topic("Basic guide"))
    .toHaveAttribute("aria-current", "true")
  await topic("Keyboard shortcuts").click()
  await expect
    .element(help().getByRole("heading", { name: "Move", exact: true }))
    .toBeVisible()
  const popup = help().element()
  expect(popup.scrollHeight).toBe(popup.clientHeight)
  await topic("Accessibility").click()
  await expect.element(help().getByText("Without a mouse")).toBeVisible()
  await userEvent.keyboard("{Escape}")
  await expect.element(help()).not.toBeInTheDocument()
  await expect.element(helpButton()).toHaveFocus()
})

test("Ctrl/Cmd+/ opens Help from a cell, without a side panel", async () => {
  await render(<DataGrid aria-label="Items" data={items} columns={columns} />)
  await lamp().click()
  await userEvent.keyboard("{ControlOrMeta>}/{/ControlOrMeta}")
  await expect.element(help()).toBeVisible()
  await help().getByRole("button", { name: "Close help" }).click()
  await expect.element(help()).not.toBeInTheDocument()
  await expect.element(lamp()).toHaveFocus()
})

test("disableHelp takes away Help and leaves the other shortcuts", async () => {
  await render(<Items disableHelp />)
  await expect.element(helpButton()).not.toBeInTheDocument()
  await lamp().click()
  await userEvent.keyboard("{ControlOrMeta>}/{/ControlOrMeta}")
  await expect.element(help()).not.toBeInTheDocument()
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .element(page.getByRole("gridcell", { name: "Chair" }))
    .toHaveFocus()
})

test("Help covers only what the Grid can do", async () => {
  const screen = await render(<Items />)
  await helpButton().click()
  await expect.element(topic("Basic guide")).toBeVisible()
  await expect.element(topic("Edit and undo")).not.toBeInTheDocument()
  await screen.unmount()
  await render(<Items defaultColumn={{ editable: true }} enableFillHandle />)
  await helpButton().click()
  await expect.element(topic("Edit and undo")).toBeVisible()
  await expect.element(topic("Select, copy and fill")).toBeVisible()
})

test("Help opened again shows the Grid as it is now", async () => {
  const screen = await render(<Items />)
  await helpButton().click()
  const tick = help().getByRole("heading", { name: "Tick rows" })
  await topic("Rows and groups").click()
  await expect.element(tick).not.toBeInTheDocument()
  await userEvent.keyboard("{Escape}")
  await expect.element(help()).not.toBeInTheDocument()
  await screen.rerender(<Items enableRowSelection />)
  await helpButton().click()
  await topic("Rows and groups").click()
  await expect.element(tick).toBeVisible()
})

test("search looks through every topic", async () => {
  await render(<Items defaultColumn={{ editable: true }} />)
  await helpButton().click()
  const search = help().getByRole("searchbox", { name: "Search help" })
  await search.fill("undo")
  await expect.element(topic("Edit and undo")).toBeVisible()
  await expect.element(topic("Columns")).not.toBeInTheDocument()
  await search.fill("keyboard shortcuts")
  await expect.element(topic("Keyboard shortcuts")).toBeVisible()
  await search.fill("zzz")
  await expect
    .element(help().getByText("Nothing in Help matches your search"))
    .toBeVisible()
})

test("helpTopics changes the topics", async () => {
  await render(
    <Items
      helpTopics={(topics) => [
        {
          id: "orders",
          title: "About these items",
          sections: [
            { id: "x", title: "Source", content: <p>From the warehouse</p> },
            { id: "y", title: "Late", content: 0 },
          ],
        },
        ...topics.filter(({ id }) => id !== "columns"),
      ]}
    />
  )
  await helpButton().click()
  await expect.element(help().getByText("From the warehouse")).toBeVisible()
  expect(help().element().textContent).toContain("Late0")
  await expect.element(topic("Columns")).not.toBeInTheDocument()
})
