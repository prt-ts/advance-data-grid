import "./host-theme.css"

import {
  createRowSelectionColumn,
  DataGrid,
  DataGridBody,
  DataGridCsvExportMenu,
  DataGridHeader,
  DataGridRoot,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  exportToCsv,
  useDataGrid,
  type DataGridOptions,
} from "@prt-ts/advance-data-grid/headless"
import { afterEach, expect, test, vi } from "vitest"
import { render, renderHook } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  price: number
  added: Date
}

const products: Product[] = [
  { id: "p1", name: "Red Lamp", price: 1234.5, added: new Date(2024, 2, 5) },
  { id: "p2", name: "Quiet Chair", price: 120, added: new Date(2024, 0, 9) },
  { id: "p3", name: "Blue Lamp", price: 25, added: new Date(2023, 11, 1) },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
  { accessorKey: "added", header: "Added", dataType: "date" },
]

async function gridOf(options: Partial<DataGridOptions<Product>> = {}) {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: products,
      columns,
      getRowId: (product) => product.id,
      locale: "en-US",
      ...options,
    })
  )
  return result
}

test("exports the visible rows with their displayed values", async () => {
  const grid = await gridOf({
    state: { columnFilters: [{ id: "name", value: "Lamp" }] },
  })

  expect(exportToCsv(grid.current)).toBe(
    [
      "Name,Price,Added",
      'Red Lamp,"$1,234.50","Mar 5, 2024"',
      'Blue Lamp,$25.00,"Dec 1, 2023"',
    ].join("\r\n")
  )
})

test("visible rows are the top pinned rows, then the centre rows, then the bottom pinned rows", async () => {
  const grid = await gridOf({
    state: {
      sorting: [{ id: "price", desc: false }],
      rowPinning: { top: ["p1"], bottom: ["p3"] },
    },
  })

  expect(exportToCsv(grid.current, { columnIds: ["name"] })).toBe(
    ["Name", "Red Lamp", "Quiet Chair", "Blue Lamp"].join("\r\n")
  )
})

test("a pinned row the filter hides is still visible, and exported", async () => {
  const grid = await gridOf({
    state: {
      columnFilters: [{ id: "name", value: "Chair" }],
      rowPinning: { top: ["p3"], bottom: [] },
    },
  })

  expect(exportToCsv(grid.current, { columnIds: ["name"] })).toBe(
    ["Name", "Blue Lamp", "Quiet Chair"].join("\r\n")
  )
})

test("selected rows follow the pinned display order", async () => {
  const grid = await gridOf({
    enableRowSelection: true,
    state: {
      rowSelection: { p1: true, p2: true, p3: true },
      rowPinning: { top: [], bottom: ["p1"] },
    },
  })

  expect(
    exportToCsv(grid.current, { rows: "selected", columnIds: ["name"] })
  ).toBe(["Name", "Quiet Chair", "Blue Lamp", "Red Lamp"].join("\r\n"))
})

test("exports every row, including ones the filter hides, in data order", async () => {
  const grid = await gridOf({
    state: {
      columnFilters: [{ id: "name", value: "Lamp" }],
      sorting: [{ id: "price", desc: false }],
    },
  })

  expect(exportToCsv(grid.current, { rows: "all", columnIds: ["name"] })).toBe(
    ["Name", "Red Lamp", "Quiet Chair", "Blue Lamp"].join("\r\n")
  )
})

test("exports only the selected rows, in display order", async () => {
  const grid = await gridOf({
    enableRowSelection: true,
    state: {
      rowSelection: { p1: true, p3: true },
      sorting: [{ id: "price", desc: false }],
    },
  })

  expect(
    exportToCsv(grid.current, { rows: "selected", columnIds: ["name"] })
  ).toBe(["Name", "Blue Lamp", "Red Lamp"].join("\r\n"))
})

test("selected rows the filter hides are still exported after the visible ones", async () => {
  const grid = await gridOf({
    enableRowSelection: true,
    state: {
      rowSelection: { p1: true, p2: true },
      columnFilters: [{ id: "name", value: "Chair" }],
    },
  })

  expect(
    exportToCsv(grid.current, { rows: "selected", columnIds: ["name"] })
  ).toBe(["Name", "Quiet Chair", "Red Lamp"].join("\r\n"))
})

test("select all matching the filter exports the matching rows minus exclusions", async () => {
  const grid = await gridOf({
    enableRowSelection: true,
    state: {
      rowSelectAll: "filtered",
      rowSelection: { p1: true },
      columnFilters: [{ id: "name", value: "Lamp" }],
    },
  })

  expect(
    exportToCsv(grid.current, { rows: "selected", columnIds: ["name"] })
  ).toBe(["Name", "Red Lamp"].join("\r\n"))
})

test("raw values write numbers and ISO dates as they are", async () => {
  const grid = await gridOf()

  expect(exportToCsv(grid.current, { values: "raw" })).toBe(
    [
      "Name,Price,Added",
      `Red Lamp,1234.5,${new Date(2024, 2, 5).toISOString()}`,
      `Quiet Chair,120,${new Date(2024, 0, 9).toISOString()}`,
      `Blue Lamp,25,${new Date(2023, 11, 1).toISOString()}`,
    ].join("\r\n")
  )
})

test("hidden columns are left out unless all columns are asked for", async () => {
  const grid = await gridOf({
    state: { columnVisibility: { price: false } },
  })

  expect(exportToCsv(grid.current).split("\r\n")[0]).toBe("Name,Added")
  expect(exportToCsv(grid.current, { columns: "all" }).split("\r\n")[0]).toBe(
    "Name,Price,Added"
  )
})

test("columns follow the grid's order and pinning", async () => {
  const grid = await gridOf({
    state: {
      columnOrder: ["added", "name", "price"],
      columnPinning: { start: ["price"], end: [] },
    },
  })

  expect(exportToCsv(grid.current).split("\r\n")[0]).toBe("Price,Added,Name")
})

test("row selection and other value-less columns are not exported", async () => {
  const grid = await gridOf({
    columns: [createRowSelectionColumn<Product>(), ...columns],
    enableRowSelection: true,
  })

  expect(exportToCsv(grid.current).split("\r\n")[0]).toBe("Name,Price,Added")
})

const groupedColumns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  {
    id: "details",
    header: "Details",
    columns: [
      { accessorKey: "price", header: "Price", dataType: "number" },
      { accessorKey: "added", header: "Added", dataType: "date" },
    ],
  },
]

test("Column Groups become header rows above the column headers", async () => {
  const grid = await gridOf({ columns: groupedColumns })

  expect(exportToCsv(grid.current).split("\r\n").slice(0, 2)).toEqual([
    ",Details,",
    "Name,Price,Added",
  ])
  expect(
    exportToCsv(grid.current, { includeColumnGroups: false }).split("\r\n")[0]
  ).toBe("Name,Price,Added")
})

test("a Column Group spans only its exported columns", async () => {
  const grid = await gridOf({
    columns: groupedColumns,
    state: { columnVisibility: { price: false } },
  })

  expect(exportToCsv(grid.current).split("\r\n").slice(0, 2)).toEqual([
    ",Details",
    "Name,Added",
  ])
  expect(
    exportToCsv(grid.current, { columns: "all" }).split("\r\n").slice(0, 2)
  ).toEqual([",Details,", "Name,Price,Added"])
})

test("the header row can be left out", async () => {
  const grid = await gridOf({ columns: groupedColumns })

  expect(
    exportToCsv(grid.current, { includeHeaders: false, columnIds: ["name"] })
  ).toBe(["Red Lamp", "Quiet Chair", "Blue Lamp"].join("\r\n"))
})

test("quotes fields with delimiters, quotes and line breaks, and defuses formulas", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: [
        { id: "1", text: 'Say "hi"' },
        { id: "2", text: "two\nlines" },
        { id: "3", text: "a;b" },
        { id: "4", text: "=SUM(A1:A2)" },
        { id: "5", text: "-5" },
      ],
      columns: [{ accessorKey: "text", header: "Text" }],
      getRowId: (row) => row.id,
    })
  )

  expect(
    exportToCsv(result.current, { delimiter: ";", lineEnding: "\n" })
  ).toBe(
    [
      "Text",
      '"Say ""hi"""',
      '"two\nlines"',
      '"a;b"',
      "'=SUM(A1:A2)",
      "'-5",
    ].join("\n")
  )
  expect(
    exportToCsv(result.current, { escapeFormulas: false }).split("\r\n")[4]
  ).toBe("=SUM(A1:A2)")
})

test("negative numbers are not mistaken for formulas", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: [{ id: "1", change: -5 }],
      columns: [
        { accessorKey: "change", header: "Change", dataType: "number" },
      ],
      getRowId: (row) => row.id,
      locale: "en-US",
    })
  )

  expect(exportToCsv(result.current)).toBe("Change\r\n-5")
})

test("all rows include the children of collapsed Tree Data rows", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: [
        { path: ["Fruit"], name: "Fruit" },
        { path: ["Fruit", "Apple"], name: "Apple" },
        { path: ["Veg"], name: "Veg" },
      ],
      columns: [{ accessorKey: "name", header: "Name" }],
      getRowId: (row) => row.path.join("/"),
      getDataPath: (row) => row.path,
    })
  )

  expect(exportToCsv(result.current)).toBe("Name\r\nFruit\r\nVeg")
  expect(exportToCsv(result.current, { rows: "all" })).toBe(
    "Name\r\nFruit\r\nApple\r\nVeg"
  )
})

interface Download {
  fileName: string
  text: string
}

function captureDownloads() {
  const downloads: Promise<Download>[] = []
  const blobs: Blob[] = []
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    blobs.push(blob as Blob)
    return `blob:download-${blobs.length}`
  })
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    const blob = blobs[Number(this.href.split("-").pop()) - 1]
    if (blob) {
      downloads.push(
        blob.arrayBuffer().then((bytes) => ({
          fileName: this.download,
          text: new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes),
        }))
      )
    }
  })
  return downloads
}

afterEach(() => {
  vi.restoreAllMocks()
})

test("the ready-made grid's export menu downloads the selected rows", async () => {
  const downloads = captureDownloads()
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      locale="en-US"
      enableRowSelection
      csvExport={{ fileName: "products.csv" }}
      style={{ height: 300, width: 600 }}
    />
  )

  await screen.getByRole("button", { name: "Export" }).click()
  await expect
    .element(screen.getByRole("menuitem", { name: /Selected rows/ }))
    .toHaveAttribute("aria-disabled", "true")
  await screen.getByRole("menuitem", { name: /Visible rows/ }).click()

  await screen
    .getByRole("row", { name: /Quiet Chair/ })
    .getByRole("checkbox", { name: "Select row" })
    .click()
  await screen.getByRole("button", { name: "Export" }).click()
  await expect
    .element(screen.getByRole("menuitem", { name: /Selected rows/ }))
    .toHaveTextContent("Selected rows1")
  await screen.getByRole("menuitem", { name: /Selected rows/ }).click()

  await expect.poll(() => downloads.length).toBe(2)
  const [visible, selected] = await Promise.all(downloads)
  expect(visible?.fileName).toBe("products.csv")
  expect(visible?.text.startsWith("\uFEFFName,Price,Added\r\nRed Lamp,")).toBe(
    true
  )
  expect(visible?.text.split("\r\n")).toHaveLength(4)
  expect(selected).toEqual({
    fileName: "products.csv",
    text: '\uFEFFName,Price,Added\r\nQuiet Chair,$120.00,"Jan 9, 2024"',
  })
})

test("the export menu block works beside a hand-built grid with raw values", async () => {
  const downloads = captureDownloads()
  function Grid() {
    const grid = useDataGrid({
      data: products,
      columns,
      getRowId: (product) => product.id,
      locale: "en-US",
    })
    return (
      <>
        <DataGridCsvExportMenu
          grid={grid}
          values="raw"
          byteOrderMark={false}
          columnIds={["name", "price"]}
          scopes={["all"]}
        />
        <DataGridRoot grid={grid} aria-label="Products" style={{ height: 300 }}>
          <DataGridHeader />
          <DataGridBody />
        </DataGridRoot>
      </>
    )
  }
  const screen = await render(<Grid />)

  await screen.getByRole("button", { name: "Export" }).click()
  await expect
    .element(screen.getByRole("menuitem"))
    .toHaveTextContent("All rows3")
  await screen.getByRole("menuitem", { name: /All rows/ }).click()

  await expect.poll(() => downloads.length).toBe(1)
  expect(await downloads[0]).toEqual({
    fileName: "export.csv",
    text: "Name,Price\r\nRed Lamp,1234.5\r\nQuiet Chair,120\r\nBlue Lamp,25",
  })
})

test("the export menu's text comes from the text table", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Produkte"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      locale="de-DE"
      enableRowSelection
      csvExport
      text={{
        csvExport: "Exportieren",
        csvExportHeading: "Als CSV exportieren",
        csvExportAllRows: "Alle Zeilen",
        csvExportVisibleRows: "Sichtbare Zeilen",
        csvExportSelectedRows: "Ausgewählte Zeilen",
      }}
      style={{ height: 300, width: 600 }}
    />
  )

  await screen.getByRole("button", { name: "Exportieren" }).click()
  await expect
    .element(screen.getByText("Als CSV exportieren"))
    .toBeInTheDocument()
  await expect
    .element(screen.getByRole("menuitem", { name: /Alle Zeilen/ }))
    .toHaveTextContent("Alle Zeilen3")
  await expect
    .element(screen.getByRole("menuitem", { name: /Sichtbare Zeilen/ }))
    .toBeInTheDocument()
  await expect
    .element(screen.getByRole("menuitem", { name: /Ausgewählte Zeilen/ }))
    .toHaveAttribute("aria-disabled", "true")
})
