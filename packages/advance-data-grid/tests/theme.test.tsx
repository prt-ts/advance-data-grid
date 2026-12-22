import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import type { CSSProperties } from "react"
import { expect, test } from "vitest"
import { render } from "vitest-browser-react"

interface Item {
  id: string
  name: string
}

const items: Item[] = [{ id: "1", name: "Desk" }]
const columns: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name" },
]

function ThemedGrid({
  className,
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return (
    <div className={className} style={style}>
      <DataGrid
        aria-label="Items"
        data={items}
        columns={columns}
        style={{ height: 200, width: 400 }}
      />
    </div>
  )
}

const colorOf = (
  element: Element,
  property: "backgroundColor" | "color" | "borderTopColor"
) => getComputedStyle(element)[property]

test("the grid takes on the host app's shadcn theme tokens", async () => {
  const screen = await render(
    <ThemedGrid
      style={
        {
          "--background": "rgb(250, 240, 230)",
          "--foreground": "rgb(20, 30, 40)",
          "--muted": "rgb(200, 210, 220)",
          "--border": "rgb(1, 2, 3)",
        } as CSSProperties
      }
    />
  )

  const grid = screen.getByRole("grid", { name: "Items" })
  await expect.element(grid).toBeVisible()
  expect(colorOf(grid.element(), "backgroundColor")).toBe("rgb(250, 240, 230)")
  expect(colorOf(grid.element(), "borderTopColor")).toBe("rgb(1, 2, 3)")
  expect(
    colorOf(screen.getByRole("gridcell", { name: "Desk" }).element(), "color")
  ).toBe("rgb(20, 30, 40)")
  expect(
    colorOf(screen.getByRole("rowgroup").first().element(), "backgroundColor")
  ).toBe("rgb(200, 210, 220)")
})

test("the grid follows the host's dark mode", async () => {
  const screen = await render(<ThemedGrid className="dark" />)

  const grid = screen.getByRole("grid", { name: "Items" })
  await expect.element(grid).toBeVisible()
  expect(colorOf(grid.element(), "backgroundColor")).toBe("oklch(0.145 0 0)")
  expect(
    colorOf(screen.getByRole("gridcell", { name: "Desk" }).element(), "color")
  ).toBe("oklch(0.985 0 0)")
})
