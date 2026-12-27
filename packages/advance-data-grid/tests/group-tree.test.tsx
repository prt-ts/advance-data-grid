import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  exportToCsv,
  getExcelSheet,
  useDataGrid,
  type DataGridLayout,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test, vi } from "vitest"
import { userEvent, type Locator } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

interface App {
  id: string
  name: string
  department: string
  status: string
  users: number
}

const apps: App[] = [
  { id: "1", name: "Payroll", department: "HR", status: "Live", users: 30 },
  { id: "2", name: "Ledger", department: "Finance", status: "Live", users: 20 },
  { id: "3", name: "Hiring", department: "HR", status: "Draft", users: 5 },
  { id: "4", name: "Leave", department: "HR", status: "Live", users: 7 },
]

const columns: DataGridColumnDef<App>[] = [
  { accessorKey: "name", header: "Name", size: 220 },
  { accessorKey: "department", header: "Department" },
  { accessorKey: "status", header: "Status" },
  { accessorKey: "users", header: "Users", dataType: "number" },
]

const base = {
  "aria-label": "Apps",
  data: apps,
  columns,
  getRowId: (app: App) => app.id,
  style: { height: 420, width: 700 },
}
type Screen = Awaited<ReturnType<typeof render>>

const texts = (screen: Screen) =>
  screen
    .getByRole("row")
    .elements()
    .map((row) => row.textContent)
const indents = (screen: Screen) =>
  [
    ...screen.container.querySelectorAll<HTMLElement>(
      '[data-slot="data-grid-row-expander"]'
    ),
  ].map((item) => item.style.paddingInlineStart)

async function openMenu(screen: Screen, header: string) {
  await userEvent.click(
    screen.getByRole("columnheader", { name: header, exact: true }),
    { button: "right" }
  )
}
const item = (screen: Screen, name: string): Locator =>
  screen.getByRole("menuitem", { name, exact: true })

test("the column menu turns a column into a tree inside the first column", async () => {
  const onLayoutChange = vi.fn<(layout: DataGridLayout) => void>()
  const screen = await render(
    <DataGrid {...base} onLayoutChange={onLayoutChange} />
  )

  await openMenu(screen, "Department")
  const labels = screen
    .getByRole("menuitem")
    .elements()
    .map((element) => element.textContent)
  expect(labels[labels.indexOf("Group by this column") + 1]).toBe(
    "Make tree by this column"
  )
  await item(screen, "Make tree by this column").click()

  await expect
    .poll(() => texts(screen))
    .toEqual(["NameStatusUsers", "HR (3)42", "Finance (1)20"])
  await userEvent.click(
    screen.getByRole("row", { name: /HR/ }).getByRole("button")
  )
  await expect
    .poll(() => texts(screen))
    .toEqual([
      "NameStatusUsers",
      "HR (3)42",
      "PayrollLive30",
      "HiringDraft5",
      "LeaveLive7",
      "Finance (1)20",
    ])
  expect(indents(screen)).toEqual(["0px", "20px", "20px", "20px", "0px"])
  await expect
    .poll(() => onLayoutChange.mock.lastCall?.[0])
    .toMatchObject({
      properties: { groupLayout: "tree" },
      grouping: ["department"],
      columnVisibility: {},
    })
})

test("more columns add levels, and the tree's column menu takes them away", async () => {
  const screen = await render(
    <DataGrid
      {...base}
      groupLayout="tree"
      initialState={{ grouping: ["department"], expanded: true }}
    />
  )
  await openMenu(screen, "Status")
  await item(screen, "Make tree by this column").click()
  await expect.poll(() => texts(screen)[0]).toBe("NameUsers")

  await openMenu(screen, "Name")
  await expect.element(item(screen, "Ungroup Status")).toBeVisible()
  const labels = screen
    .getByRole("menuitem")
    .elements()
    .map((element) => element.textContent)
  const at = labels.indexOf("Make tree by this column")
  expect(labels.slice(at + 1, at + 4)).toEqual([
    "Ungroup Department",
    "Ungroup Status",
    "Hide column",
  ])
  await item(screen, "Ungroup Department").click()

  await expect
    .poll(() => texts(screen))
    .toEqual(expect.arrayContaining(["NameDepartmentUsers", "Live (3)57"]))
})

test("grouping by a column goes back to a column for each group", async () => {
  const screen = await render(
    <DataGrid
      {...base}
      groupLayout="tree"
      initialState={{ grouping: ["department"] }}
    />
  )
  await openMenu(screen, "Status")
  await item(screen, "Group by this column").click()
  await expect.poll(() => texts(screen)[0]).toBe("DepartmentStatusNameUsers")
})

test("sorting the tree's column sorts the groups and the rows in them", async () => {
  const { result, act } = await renderHook(() =>
    useDataGrid<App>({
      ...base,
      groupLayout: "tree",
      initialState: { grouping: ["department", "status"], expanded: true },
    })
  )
  const names = () =>
    result.current
      .getRowModel()
      .rows.map((row) => row.getAllCellsByColumnId().name!.getFormattedValue())

  await act(() => result.current.setSorting([{ id: "name", desc: false }]))
  expect(names()).toEqual([
    "Finance",
    "Live",
    "Ledger",
    "HR",
    "Draft",
    "Hiring",
    "Live",
    "Leave",
    "Payroll",
  ])
  await act(() => result.current.setSorting([{ id: "name", desc: true }]))
  expect(names()[0]).toBe("HR")
})

test("a pinned grouped column goes too, and treeColumnId moves the tree", async () => {
  const { result } = await renderHook(() =>
    useDataGrid<App>({
      ...base,
      groupLayout: "tree",
      treeColumnId: "status",
      initialState: {
        grouping: ["department"],
        columnPinning: { start: ["department"], end: [] },
      },
    })
  )
  const grid = result.current
  expect(grid.getVisibleLeafColumns().map(({ id }) => id)).toEqual([
    "name",
    "status",
    "users",
  ])
  expect(grid.getStartVisibleLeafColumns()).toEqual([])
  expect(grid.getGroupTreeColumnId()).toBe("status")
  expect(grid.getColumn("department")?.getCanHide()).toBe(false)
})

test("the tree stays in the grouped column when no other can hold it", async () => {
  const { result } = await renderHook(() =>
    useDataGrid<App>({
      ...base,
      groupLayout: "tree",
      initialState: {
        grouping: ["department", "status"],
        expanded: true,
        columnVisibility: { name: false, users: false },
      },
    })
  )
  const grid = result.current
  expect(grid.getVisibleLeafColumns().map(({ id }) => id)).toEqual([
    "department",
  ])
  expect(
    grid
      .getRowModel()
      .rows.slice(0, 2)
      .map((row) => row.getVisibleCells()[0]!.getFormattedValue())
  ).toEqual(["HR", "Live"])
})

test("Pivot Mode shows its row groups as a tree in one column", async () => {
  const screen = await render(
    <DataGrid
      {...base}
      groupLayout="tree"
      initialState={{
        grouping: ["department", "status"],
        expanded: true,
        pivot: { enabled: true, columns: [], values: ["users"] },
      }}
    />
  )
  await expect
    .poll(() => texts(screen).slice(0, 4))
    .toEqual([
      expect.stringMatching(/^Department(?!Status)/),
      "HR (3)42",
      "Live (2)37",
      "Draft (1)5",
    ])
})

test("exports and find see the group names in the tree's column", async () => {
  const { result, act } = await renderHook(() =>
    useDataGrid<App>({
      ...base,
      groupLayout: "tree",
      initialState: { grouping: ["department"] },
    })
  )
  const options = { columnIds: ["name"], includeHeaders: false }
  expect(
    exportToCsv(result.current, { ...options, values: "raw" }).trim()
  ).toBe("HR\r\nFinance")
  expect(getExcelSheet(result.current, options).rows[0]).toMatchObject({
    kind: "group",
    cells: [{ value: "HR (3)" }],
  })

  await act(() => result.current.setFind({ open: true, query: "finan" }))
  expect(
    result.current.getFindMatches().map(({ cell }) => cell.column.id)
  ).toEqual(["name"])
})

test("a group's text in a number column stays text when exported or pasted", async () => {
  const onCellEdit = vi.fn()
  const formula = apps.map((app) => ({ ...app, department: "=1+1" }))
  const props = {
    ...base,
    data: formula,
    columns: columns.map((column) => ({ ...column, editable: true })),
    groupLayout: "tree" as const,
    treeColumnId: "users",
    initialState: { grouping: ["department"], expanded: true as const },
  }
  const { result } = await renderHook(() => useDataGrid<App>(props))
  const options = { columnIds: ["users"], includeHeaders: false }
  for (const values of ["raw", "formatted"] as const) {
    expect(exportToCsv(result.current, { ...options, values })).toMatch(
      /^'=1\+1/
    )
  }

  const screen = await render(
    <DataGrid {...props} onEditTransaction={onCellEdit} />
  )
  const cells = (row: number) =>
    screen.getByRole("row").nth(row).getByRole("gridcell").last()
  const send = (type: "copy" | "paste", data: DataTransfer) =>
    document.activeElement!.dispatchEvent(
      new ClipboardEvent(type, {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      })
    )
  const data = new DataTransfer()
  await cells(1).click({ position: { x: 90, y: 10 } })
  send("copy", data)
  expect(data.getData("text/plain")).toContain("=1+1")
  await cells(2).click()
  send("paste", data)
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(onCellEdit).not.toHaveBeenCalled()
  await expect.element(cells(2)).toHaveTextContent("30")
})

test("Find follows the tree to another column", async () => {
  const { result, rerender, act } = await renderHook(
    (props?: { treeColumnId: string }) =>
      useDataGrid<App>({
        ...base,
        groupLayout: "tree",
        treeColumnId: props?.treeColumnId ?? "name",
        initialState: { grouping: ["department"] },
      })
  )
  const found = () =>
    result.current.getFindMatches().map(({ cell }) => cell.column.id)
  await act(() => result.current.setFind({ open: true, query: "finan" }))
  expect(found()).toEqual(["name"])
  await rerender({ treeColumnId: "users" })
  expect(found()).toEqual(["users"])
})

test("the tree always has a visible column", async () => {
  const visible = async (options: object) => {
    const { result } = await renderHook(() =>
      useDataGrid<App>({ ...base, groupLayout: "tree", ...options })
    )
    return [
      result.current.getVisibleLeafColumns().map(({ id }) => id),
      result.current.getGroupTreeColumnId(),
    ]
  }
  const grouping = ["department", "status"]
  // the grouped column was hidden before, like the others
  expect(
    await visible({
      initialState: {
        grouping,
        columnVisibility: { department: false, name: false, users: false },
      },
    })
  ).toEqual([["department"], "department"])
  // a column without data can hold it when it is chosen
  expect(
    await visible({
      columns: [...columns, { id: "tree", header: "Tree" }],
      treeColumnId: "tree",
      initialState: {
        grouping,
        columnVisibility: { name: false, users: false },
      },
    })
  ).toEqual([["tree"], "tree"])
})
