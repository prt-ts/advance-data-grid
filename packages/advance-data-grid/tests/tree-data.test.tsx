import {
  DataGrid,
  DataGridBody,
  DataGridCell,
  DataGridHeader,
  DataGridRoot,
  DataGridRow,
  DataGridRowExpander,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  useDataGrid,
  type DataGridState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { render } from "vitest-browser-react"

interface FileNode {
  id: string
  name: string
  size: number
  children?: FileNode[]
}

const files: FileNode[] = [
  {
    id: "docs",
    name: "Documents",
    size: 30,
    children: [
      {
        id: "work",
        name: "Work",
        size: 20,
        children: [{ id: "plan", name: "plan.txt", size: 20 }],
      },
      { id: "notes", name: "notes.md", size: 10 },
    ],
  },
  { id: "readme", name: "README", size: 1 },
]

const fileColumns: DataGridColumnDef<FileNode>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "size", header: "Size", dataType: "number" },
]

const box = { height: 400, width: 600 }

test("Tree Data from sub-rows starts collapsed and expands level by level", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Files"
      data={files}
      columns={fileColumns}
      getRowId={(file) => file.id}
      getSubRows={(file) => file.children}
      style={box}
    />
  )

  const tree = screen.getByRole("treegrid", { name: "Files" })
  const documents = tree.getByRole("row", { name: /Documents/ })
  await expect.element(documents).toHaveAttribute("aria-level", "1")
  await expect.element(documents).toHaveAttribute("aria-expanded", "false")
  await expect
    .element(tree.getByRole("row", { name: /README/ }))
    .not.toHaveAttribute("aria-expanded")
  expect(tree.getByRole("row", { name: /Work/ }).query()).toBeNull()

  await documents.getByRole("button", { name: "Expand" }).click()

  await expect.element(documents).toHaveAttribute("aria-expanded", "true")
  const work = tree.getByRole("row", { name: /Work/ })
  await expect.element(work).toHaveAttribute("aria-level", "2")
  await expect
    .element(tree.getByRole("row", { name: /notes\.md/ }))
    .toHaveAttribute("aria-level", "2")
  expect(tree.getByRole("row", { name: /plan\.txt/ }).query()).toBeNull()

  await work.getByRole("button", { name: "Expand" }).click()
  await expect
    .element(tree.getByRole("row", { name: /plan\.txt/ }))
    .toHaveAttribute("aria-level", "3")
  expect(
    tree
      .getByRole("row")
      .elements()
      .map((row) => row.textContent)
  ).toEqual([
    "NameSize",
    "Documents30",
    "Work20",
    "plan.txt20",
    "notes.md10",
    "README1",
  ])

  await documents.getByRole("button", { name: "Collapse" }).click()
  await expect.element(documents).toHaveAttribute("aria-expanded", "false")
  expect(tree.getByRole("row", { name: /Work/ }).query()).toBeNull()
})

interface Employee {
  path: string[]
  title: string
}

const staff: Employee[] = [
  { path: ["Ada"], title: "CEO" },
  { path: ["Ada", "Grace"], title: "CTO" },
  { path: ["Ada", "Grace", "Linus"], title: "Engineer" },
  { path: ["Ada", "Alan"], title: "CFO" },
]

const staffColumns: DataGridColumnDef<Employee>[] = [
  { id: "name", accessorFn: (e) => e.path.at(-1), header: "Name" },
  { accessorKey: "title", header: "Title" },
]

test("Tree Data from a parent path nests each row under its parent and indents it", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Staff"
      data={staff}
      columns={staffColumns}
      getRowId={(e) => e.path.join("/")}
      getDataPath={(e) => e.path}
      initialState={{ expanded: true }}
      style={box}
    />
  )

  const tree = screen.getByRole("treegrid", { name: "Staff" })
  await expect
    .element(tree.getByRole("row", { name: /Linus/ }))
    .toHaveAttribute("aria-level", "3")
  expect(
    tree
      .getByRole("row")
      .elements()
      .map((row) => row.textContent)
  ).toEqual(["NameTitle", "AdaCEO", "GraceCTO", "LinusEngineer", "AlanCFO"])

  const textStart = (name: string) =>
    tree.getByText(name, { exact: true }).element().getBoundingClientRect().left
  expect(textStart("Grace")).toBeGreaterThan(textStart("Ada"))
  expect(textStart("Linus")).toBeGreaterThan(textStart("Grace"))
  expect(textStart("Alan")).toBe(textStart("Grace"))
})

test("filtering Tree Data keeps the ancestors of matching rows", async () => {
  const columns: DataGridColumnDef<FileNode>[] = [
    {
      accessorKey: "name",
      header: "Name",
      filterFn: (row, columnId, value: string) =>
        String(row.getValue(columnId)).includes(value),
    },
    { accessorKey: "size", header: "Size", dataType: "number" },
  ]
  const screen = await render(
    <DataGrid
      aria-label="Files"
      data={files}
      columns={columns}
      getRowId={(file) => file.id}
      getSubRows={(file) => file.children}
      initialState={{
        expanded: true,
        columnFilters: [{ id: "name", value: "plan" }],
      }}
      style={box}
    />
  )

  const tree = screen.getByRole("treegrid", { name: "Files" })
  await expect
    .element(tree.getByRole("row", { name: /plan\.txt/ }))
    .toHaveAttribute("aria-level", "3")
  expect(
    tree
      .getByRole("row")
      .elements()
      .map((row) => row.textContent)
  ).toEqual(["NameSize", "Documents30", "Work20", "plan.txt20"])
})

test("the consumer controls which rows are expanded and picks the tree column", async () => {
  const changes: DataGridState["expanded"][] = []
  function ControlledFiles() {
    const [expanded, setExpanded] = useState<DataGridState["expanded"]>({
      docs: true,
    })
    return (
      <DataGrid
        aria-label="Files"
        data={files}
        columns={fileColumns}
        getRowId={(file) => file.id}
        getSubRows={(file) => file.children}
        treeColumnId="size"
        state={{ expanded }}
        onExpandedChange={(updater) =>
          setExpanded((old) => {
            const next = typeof updater === "function" ? updater(old) : updater
            changes.push(next)
            return next
          })
        }
        style={box}
      />
    )
  }
  const screen = await render(<ControlledFiles />)

  const tree = screen.getByRole("treegrid", { name: "Files" })
  const work = tree.getByRole("row", { name: /Work/ })
  await expect.element(work).toHaveAttribute("aria-expanded", "false")
  const [nameCell, sizeCell] = work.getByRole("gridcell").all()
  expect(nameCell!.getByRole("button").query()).toBeNull()
  await expect.element(sizeCell!.getByRole("button")).toBeVisible()

  await work.getByRole("button", { name: "Expand" }).click()

  await expect.element(work).toHaveAttribute("aria-expanded", "true")
  expect(changes.at(-1)).toEqual({ docs: true, work: true })
})

test("the row expander building block composes into a custom cell", async () => {
  function FileTree() {
    const grid = useDataGrid({
      data: files,
      columns: fileColumns,
      getRowId: (file) => file.id,
      getSubRows: (file) => file.children,
      initialState: { expanded: true },
    })
    return (
      <DataGridRoot grid={grid} aria-label="Files" style={box}>
        <DataGridHeader />
        <DataGridBody<FileNode>>
          {(row) => (
            <DataGridRow row={row}>
              {(cell) =>
                cell.getIsTreeCell() ? (
                  <DataGridCell cell={cell}>
                    <DataGridRowExpander row={row} indent={40}>
                      📁 {row.original.name}
                    </DataGridRowExpander>
                  </DataGridCell>
                ) : (
                  <DataGridCell cell={cell} />
                )
              }
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(<FileTree />)

  const tree = screen.getByRole("treegrid", { name: "Files" })
  const work = tree.getByRole("row", { name: /Work/ })
  await expect.element(work).toHaveTextContent("📁 Work20")
  const textStart = (name: string) =>
    tree.getByText(name).element().getBoundingClientRect().left
  expect(textStart("📁 Work") - textStart("📁 Documents")).toBe(40)

  await work.getByRole("button", { name: "Collapse" }).click()
  expect(tree.getByRole("row", { name: /plan\.txt/ }).query()).toBeNull()
})
