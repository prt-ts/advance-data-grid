import {
  createDarkTheme,
  createLightTheme,
  FluentProvider,
  teamsHighContrastTheme,
  webDarkTheme,
  webLightTheme,
  type BrandVariants,
  type Theme,
} from "@fluentui/react-components"
import {
  DataGrid,
  DataGridBody,
  DataGridCell,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridRoot,
  DataGridRow,
  DataGridRowExpander,
  useDataGrid,
  type DataGridColumnDef,
  type DataGridProps,
} from "@prt-ts/advance-data-grid/fluent"
import { createRef } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = Array.from({ length: 100_000 }, (_, index) => ({
  id: `o${index}`,
  product: `Product ${index}`,
  quantity: index % 50,
}))
const few = orders.slice(0, 3)

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Order", size: 120 },
  { accessorKey: "product", header: "Product", size: 160 },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

const brand = Object.fromEntries(
  Array.from({ length: 16 }, (_, index) => [
    (index + 1) * 10,
    `rgb(${60 + index * 12}, ${index * 14}, ${40 + index * 12})`,
  ])
) as unknown as BrandVariants

const themes: Record<string, Theme> = {
  light: webLightTheme,
  dark: webDarkTheme,
  "high contrast": teamsHighContrastTheme,
  "custom brand, light": createLightTheme(brand),
  "custom brand, dark": createDarkTheme(brand),
}

function renderGrid(
  props: Partial<DataGridProps<Order>> = {},
  theme: Theme = webLightTheme,
  dir: "ltr" | "rtl" = "ltr"
) {
  return render(
    <FluentProvider theme={theme} dir={dir}>
      <DataGrid
        aria-label="Orders"
        data={few}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 400, width: 500 }}
        {...props}
      />
    </FluentProvider>
  )
}

function rgb(color: string): [number, number, number] {
  const context = document.createElement("canvas").getContext("2d")!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

function contrast(a: string, b: string) {
  const [light = 0, dark = 0] = [a, b]
    .map((color) => {
      const [r = 0, g = 0, b = 0] = rgb(color).map((channel) => {
        const c = channel / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    })
    .sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const styleOf = (element: Element) => getComputedStyle(element)

test.each(Object.entries(themes))(
  "100,000 rows render and scroll in the %s theme's colors",
  async (_, theme) => {
    const screen = await renderGrid({ data: orders }, theme)
    const grid = screen.getByRole("grid", { name: "Orders" })
    await expect
      .element(grid.getByRole("gridcell", { name: "Product 0", exact: true }))
      .toBeVisible()

    const element = grid.element()
    expect(element.getAttribute("aria-rowcount")).toBe("100001")
    expect(rgb(styleOf(element).backgroundColor)).toEqual(
      rgb(theme.colorNeutralBackground1)
    )
    expect(rgb(styleOf(element).color)).toEqual(
      rgb(theme.colorNeutralForeground1)
    )

    element.scrollTop = element.scrollHeight
    const last = grid.getByRole("gridcell", { name: "Product 99999" })
    await expect.element(last).toBeVisible()
    expect(grid.getByRole("row").elements().length).toBeLessThan(60)

    const row = last.element().closest<HTMLElement>('[role="row"]')!
    await userEvent.hover(last)
    await expect
      .poll(() => rgb(styleOf(row).backgroundColor))
      .toEqual(rgb(theme.colorNeutralBackground1Hover))
    expect(
      contrast(styleOf(row).color, styleOf(row).backgroundColor)
    ).toBeGreaterThanOrEqual(4.5)
  }
)

test("a custom brand color marks the Cell Range", async () => {
  const theme = themes["custom brand, light"]!
  const screen = await renderGrid({}, theme)

  await screen.getByRole("gridcell", { name: "Product 1" }).click()
  await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}")

  await expect
    .poll(() => {
      const outline = document.querySelector(
        '[data-slot="data-grid-range-outline"]'
      )
      return outline && rgb(styleOf(outline).borderTopColor)
    })
    .toEqual(rgb(theme.colorCompoundBrandStroke))
})

test.each(Object.entries(themes))(
  "the focused cell in a Cell Range has a thinner outline in the %s theme",
  async (_, theme) => {
    const screen = await renderGrid({}, theme)
    const cell = screen.getByRole("gridcell", { name: "Product 1" })
    await cell.click()
    const style = styleOf(cell.element())
    expect(style.outlineWidth).toBe("2px")

    await userEvent.keyboard("{Control>} {/Control}")
    await expect.element(cell).toHaveFocus()
    await expect.poll(() => style.outlineWidth).toBe("1px")
    expect(style.outlineStyle).toBe("solid")
    // see-through, so it is lighter than the range's own outline
    expect(style.outlineColor).toMatch(/\/ 0\.8\)$/)

    await cell.click()
    await expect.poll(() => style.outlineWidth).toBe("2px")
  }
)

test("cells keep their size and line up with their headers without a CSS reset", async () => {
  const screen = await renderGrid({
    initialState: { columnPinning: { start: ["id"], end: [] } },
  })
  const box = (role: "columnheader" | "gridcell", name: string) =>
    screen
      .getByRole(role, { name, exact: true })
      .element()
      .getBoundingClientRect()

  await expect
    .element(screen.getByRole("gridcell", { name: "o0", exact: true }))
    .toBeVisible()
  for (const [header, cell] of [
    ["Order", "o0"],
    ["Product", "Product 0"],
  ] as const) {
    expect(box("columnheader", header).left).toBe(box("gridcell", cell).left)
    expect(box("columnheader", header).width).toBe(box("gridcell", cell).width)
  }
  const [first, second] = [box("gridcell", "o0"), box("gridcell", "o1")]
  const row = screen
    .getByRole("gridcell", { name: "o0", exact: true })
    .element()
    .closest('[role="row"]')!
  expect(row.getBoundingClientRect().height).toBe(second.top - first.top)
})

test("a pinned cell hides the cells that scroll under it, also while its row is hovered", async () => {
  const screen = await renderGrid({
    initialState: { columnPinning: { start: ["id"], end: [] } },
  })
  const pinned = screen.getByRole("gridcell", { name: "o1", exact: true })
  const background = () => rgb(styleOf(pinned.element()).backgroundColor)

  // the mouse may still be over a row from the test before
  await screen.getByRole("columnheader", { name: "Order" }).hover()
  await expect
    .poll(background)
    .toEqual(rgb(webLightTheme.colorNeutralBackground1))
  await pinned.hover()
  await expect
    .poll(background)
    .toEqual(rgb(webLightTheme.colorNeutralBackground1Hover))
})

test("the building blocks take refs, classes and custom content like the shadcn Grid's", async () => {
  const root = createRef<HTMLDivElement>()
  const body = createRef<HTMLDivElement>()
  function Blocks() {
    const grid = useDataGrid({
      data: few,
      columns,
      getRowId: (order) => order.id,
    })
    return (
      <DataGridRoot
        ref={root}
        grid={grid}
        aria-label="Blocks"
        className="my-grid"
        style={{ height: 300 }}
      >
        <DataGridHeader>
          {(header) => (
            <DataGridHeaderCell header={header} data-testid={header.id} />
          )}
        </DataGridHeader>
        <DataGridBody<Order> ref={body}>
          {(row) => (
            <DataGridRow row={row} className="my-row">
              {(cell) => (
                <DataGridCell cell={cell}>
                  {cell.column.id === "product"
                    ? row.original.product.toUpperCase()
                    : undefined}
                </DataGridCell>
              )}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(
    <FluentProvider theme={webLightTheme}>
      <Blocks />
    </FluentProvider>
  )

  await expect
    .element(screen.getByRole("gridcell", { name: "PRODUCT 2" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "o2", exact: true }))
    .toBeVisible()
  expect(root.current).toBe(
    screen.getByRole("grid", { name: "Blocks" }).element()
  )
  expect(root.current?.classList.contains("my-grid")).toBe(true)
  expect(body.current?.dataset.slot).toBe("data-grid-body")
  expect(document.querySelectorAll(".my-row")).toHaveLength(3)
  await expect.element(screen.getByTestId("product")).toBeVisible()
})

test("a custom cell can add the row expander itself", async () => {
  interface Folder {
    id: string
    children?: Folder[]
  }
  const folders: Folder[] = [{ id: "docs", children: [{ id: "guide" }] }]
  function Tree() {
    const grid = useDataGrid<Folder>({
      data: folders,
      columns: [{ accessorKey: "id", header: "Name" }],
      getRowId: (folder) => folder.id,
      getSubRows: (folder) => folder.children,
    })
    return (
      <DataGridRoot grid={grid} aria-label="Tree" style={{ height: 300 }}>
        <DataGridHeader />
        <DataGridBody<Folder>>
          {(row) => (
            <DataGridRow row={row}>
              {(cell) => (
                <DataGridCell cell={cell}>
                  <DataGridRowExpander row={row}>
                    {row.original.id.toUpperCase()}
                  </DataGridRowExpander>
                </DataGridCell>
              )}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(
    <FluentProvider theme={webLightTheme}>
      <Tree />
    </FluentProvider>
  )

  await screen.getByRole("button", { name: "Expand" }).click()

  await expect.element(screen.getByText("GUIDE")).toBeVisible()
})

const openMenu = async (
  screen: Awaited<ReturnType<typeof renderGrid>>,
  name: string
) => {
  const header = screen.getByRole("columnheader", { name, exact: true })
  ;(header.element() as HTMLElement).focus()
  await userEvent.keyboard("{Shift>}{F10}{/Shift}")
  await expect.element(page.getByRole("menu")).toBeVisible()
  return header
}

test("a menu, a filter and a popup editor opened from the Grid keep the app's theme", async () => {
  const theme = themes["custom brand, light"]!
  const screen = await renderGrid(
    {
      columns: columns.map((column) => ({
        ...column,
        editable: true,
        cellEditor: "longText",
      })),
    },
    theme
  )
  const usesTheme = (element: Element) => {
    expect(
      screen
        .getByRole("grid", { includeHidden: true })
        .element()
        .contains(element)
    ).toBe(false)
    expect(
      styleOf(element).getPropertyValue("--colorCompoundBrandStroke").trim()
    ).toBe(theme.colorCompoundBrandStroke)
  }

  await openMenu(screen, "Product")
  usesTheme(page.getByRole("menu").element())
  await userEvent.keyboard("{Escape}")

  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
  const filter = page.getByRole("dialog", { name: "Filter Product" })
  await expect.element(filter).toBeVisible()
  usesTheme(filter.element())
  await userEvent.keyboard("{Escape}")

  await screen.getByRole("gridcell", { name: "Product 1" }).dblClick()
  const editor = page.getByRole("dialog", { name: "Edit Product" })
  await expect.element(editor).toBeVisible()
  usesTheme(editor.element())
})

test("submenus and ticked items in the column menu work from the keyboard", async () => {
  const chosen: string[] = []
  const screen = await renderGrid({
    columnMenuItems: () => [
      {
        id: "share",
        label: "Share",
        items: [
          { id: "mail", label: "Mail", onSelect: () => chosen.push("mail") },
        ],
      },
      {
        id: "highlight",
        label: "Highlight",
        checked: true,
        onSelect: () => chosen.push("highlight"),
      },
    ],
  })
  const header = await openMenu(screen, "Product")

  await userEvent.keyboard("{ArrowDown}{Enter}")
  expect(chosen).toEqual(["highlight"])
  await expect
    .element(page.getByRole("menuitemcheckbox", { name: "Highlight" }))
    .toHaveAttribute("aria-checked", "true")

  await userEvent.keyboard("{ArrowUp}{ArrowRight}")
  await expect
    .element(page.getByRole("menuitem", { name: "Mail" }))
    .toHaveFocus()
  await userEvent.keyboard("{Enter}")
  expect(chosen).toEqual(["highlight", "mail"])
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument()
  await expect.element(header).toHaveFocus()
})

test.each(["ltr", "rtl"] as const)(
  "a right-click opens the column menu at the pointer (%s)",
  async (dir) => {
    const screen = await renderGrid({ direction: dir }, webLightTheme, dir)
    const header = screen
      .getByRole("columnheader", { name: "Order", exact: true })
      .element()
    const { left, top } = header.getBoundingClientRect()
    header.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: left + 60,
        clientY: top + 10,
      })
    )
    await expect.element(page.getByRole("menu")).toBeVisible()
    // from the header, which moves when opening the menu scrolls the page
    const distance = () => {
      const box = page.getByRole("menu").element().getBoundingClientRect()
      const edge = dir === "ltr" ? box.left : box.right
      return Math.round(edge - header.getBoundingClientRect().left)
    }
    await expect.poll(distance).toBe(60)
  }
)

test.each([
  ["rtl", "ltr"],
  ["ltr", "rtl"],
] as const)(
  "a %s Grid in a %s app keeps its own direction, also in its menu",
  async (direction, app) => {
    await page.viewport(1000, 600)
    const screen = await renderGrid(
      { direction, enableRowSelection: true },
      webLightTheme,
      app
    )
    const grid = screen.getByRole("grid", { name: "Orders" }).element()
    await openMenu(screen, "Product")
    const menu = page.getByRole("menu").element()
    expect(styleOf(grid).direction).toBe(direction)
    expect(styleOf(menu).direction).toBe(direction)
    // the menu ends where its header does
    const side = direction === "rtl" ? "left" : "right"
    const edge = (element: Element) =>
      Math.round(element.getBoundingClientRect()[side])
    const header = screen
      .getByRole("columnheader", { name: "Product", exact: true })
      .element()
    await expect.poll(() => edge(menu)).toBe(edge(header))
    // a checkbox reads from its cell's start
    const checkbox = screen.getByRole("checkbox").first().element()
    const box = checkbox.closest('[role="columnheader"]')!
    const start = direction === "rtl" ? "right" : "left"
    expect(
      Math.abs(
        checkbox.nextElementSibling!.getBoundingClientRect()[start] -
          box.getBoundingClientRect()[start]
      )
    ).toBe(12)
  }
)

test("selected rows have an edge in the high contrast theme only", async () => {
  const edgeOf = () =>
    getComputedStyle(
      document.querySelector('[role="row"][data-selected]')!,
      "::before"
    ).borderTopColor
  const props = {
    enableRowSelection: true,
    initialState: { rowSelection: { o1: true } },
  } as const
  const light = await renderGrid(props)
  await expect.element(light.getByRole("grid")).toBeVisible()
  expect(edgeOf()).toBe("rgba(0, 0, 0, 0)")
  await light.unmount()

  await renderGrid(props, teamsHighContrastTheme)
  expect(
    contrast(edgeOf(), teamsHighContrastTheme.colorNeutralBackground1)
  ).toBeGreaterThanOrEqual(3)
})

test("Help moves to the side panel and back, on the same topic", async () => {
  await renderGrid({ sidePanel: true, style: { height: 400, width: 900 } })
  const helpButton = page.getByRole("button", { name: "Help", exact: true })
  const popup = page.getByRole("dialog", { name: "Help", exact: true })
  await helpButton.click()
  await popup.getByRole("button", { name: "Accessibility" }).click()
  await popup.getByRole("button", { name: "Open in side panel" }).click()
  await expect.element(popup).not.toBeInTheDocument()
  const topics = page.getByRole("combobox", { name: "Help topics" })
  await expect.element(topics).toHaveValue("accessibility")
  await expect.element(page.getByText("Without a mouse")).toBeVisible()

  const cell = page.getByRole("gridcell", { name: "Product 1" })
  await cell.click()
  await expect.element(cell).toHaveFocus()
  await userEvent.keyboard("{ControlOrMeta>}/{/ControlOrMeta}")
  await expect
    .element(page.getByRole("searchbox", { name: "Search help" }))
    .toHaveFocus()

  await page.getByRole("button", { name: "Open in popup" }).click()
  await expect.element(popup).toBeVisible()
  await expect.element(topics).not.toBeInTheDocument()
  await expect
    .element(popup.getByRole("button", { name: "Accessibility" }))
    .toHaveAttribute("aria-current", "true")
  await userEvent.keyboard("{Escape}")
  await expect.element(popup).not.toBeInTheDocument()
  await expect.element(helpButton).toHaveFocus()
})
