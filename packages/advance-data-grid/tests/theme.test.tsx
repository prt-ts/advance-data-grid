import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import type { CSSProperties } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"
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
  expect(colorOf(grid.element(), "backgroundColor")).toBe(
    "oklch(0.19 0.018 265)"
  )
  expect(
    colorOf(screen.getByRole("gridcell", { name: "Desk" }).element(), "color")
  ).toBe("oklch(0.95 0.008 262)")
})

const toRgb = (color: string) => {
  const context = document.createElement("canvas").getContext("2d")!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return [r!, g!, b!]
}

const luminance = (color: string) => {
  const [r, g, b] = toRgb(color).map((channel) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

for (const mode of ["light", "dark"] as const) {
  test(`the focused cell has a visible focus ring with 3:1 contrast (${mode})`, async () => {
    const screen = await render(
      <ThemedGrid className={mode === "dark" ? "dark" : undefined} />
    )
    const cell = screen.getByRole("gridcell", { name: "Desk" })
    await cell.click()
    await expect.element(cell).toHaveFocus()

    const style = getComputedStyle(cell.element())
    expect(style.outlineStyle).toBe("solid")
    expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2)
    const background = colorOf(
      screen.getByRole("grid", { name: "Items" }).element(),
      "backgroundColor"
    )
    expect(contrast(style.outlineColor, background)).toBeGreaterThanOrEqual(3)
  })
}

// what the eye sees of colors laid over each other
const layered = (...layers: [color: string, opacity?: number][]) => {
  const context = document.createElement("canvas").getContext("2d")!
  for (const [color, opacity = 1] of layers) {
    context.globalAlpha = opacity
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
  }
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return `rgb(${r}, ${g}, ${b})`
}

for (const mode of ["light", "dark"] as const) {
  test(`the focused cell in a Cell Range has a quieter ring, still with 3:1 contrast (${mode})`, async () => {
    const screen = await render(
      <ThemedGrid className={mode === "dark" ? "dark" : undefined} />
    )
    const cell = screen.getByRole("gridcell", { name: "Desk" })
    await cell.click()
    const style = getComputedStyle(cell.element())
    const alone = style.outlineColor
    expect(style.outlineWidth).toBe("2px")

    await userEvent.keyboard("{Control>} {/Control}")
    await expect.element(cell).toHaveFocus()
    await expect.poll(() => style.outlineWidth).toBe("1px")
    expect(style.outlineStyle).toBe("solid")
    const background = colorOf(
      screen.getByRole("grid", { name: "Items" }).element(),
      "backgroundColor"
    )
    const tinted = layered([background], [alone, 0.1])
    const ring = layered([tinted], [style.outlineColor])
    expect(contrast(ring, tinted)).toBeGreaterThanOrEqual(3)
    expect(contrast(ring, tinted)).toBeLessThan(contrast(alone, tinted))

    await cell.click()
    await expect.poll(() => style.outlineWidth).toBe("2px")
  })
}
