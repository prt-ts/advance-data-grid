import "./host-theme.css"

import {
  DataGrid,
  DataGridBody,
  DataGridExportMenu,
  DataGridHeader,
  DataGridRoot,
} from "@prt-ts/advance-data-grid"
import {
  useDataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
} from "@prt-ts/advance-data-grid/headless"
import { downloadExcel, exportToExcel } from "@prt-ts/advance-data-grid/excel"
import ExcelJS from "exceljs"
import { afterEach, expect, test, vi } from "vitest"
import { render, renderHook } from "vitest-browser-react"

interface Product {
  id: string
  name: string
  price: number
  stock: number
  discount: number
  added: Date
  active: boolean
}

const products: Product[] = [
  {
    id: "p1",
    name: "Red Lamp",
    price: 1234.5,
    stock: 1200,
    discount: 0.125,
    added: new Date(2024, 2, 5),
    active: true,
  },
  {
    id: "p2",
    name: "Quiet Chair",
    price: 120,
    stock: 3.25,
    discount: 0,
    added: new Date(2024, 0, 9),
    active: false,
  },
]

const columns: DataGridColumnDef<Product>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
  { accessorKey: "stock", header: "Stock", dataType: "number" },
  { accessorKey: "discount", header: "Discount", dataType: "percent" },
  { accessorKey: "added", header: "Added", dataType: "date" },
  { accessorKey: "active", header: "Active", dataType: "boolean" },
]

async function gridOf<TData extends { id: string } = Product>(
  options: Partial<DataGridOptions<TData>> = {}
) {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: products,
      columns,
      getRowId: (row: { id: string }) => row.id,
      locale: "en-US",
      ...options,
    } as DataGridOptions<TData>)
  )
  return result
}

async function readBack(bytes: Uint8Array<ArrayBuffer>) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes.buffer)
  const sheet = workbook.worksheets[0]
  if (!sheet) throw new Error("no worksheet")
  return sheet
}

const cell = (sheet: ExcelJS.Worksheet, address: string) => {
  const { value, numFmt } = sheet.getCell(address)
  return { value, numFmt }
}

test("writes numbers, dates and booleans as typed cells formatted like the grid", async () => {
  const grid = await gridOf()

  const sheet = await readBack(await exportToExcel(grid.current))

  expect(sheet.getRow(1).values).toEqual([
    undefined,
    "Name",
    "Price",
    "Stock",
    "Discount",
    "Added",
    "Active",
  ])
  expect(cell(sheet, "A2").value).toBe("Red Lamp")
  expect(cell(sheet, "B2")).toEqual({ value: 1234.5, numFmt: "$#,##0.00" })
  expect(cell(sheet, "C2")).toEqual({ value: 1200, numFmt: "#,##0" })
  expect(cell(sheet, "C3")).toEqual({ value: 3.25, numFmt: "#,##0.00" })
  expect(cell(sheet, "D2")).toEqual({ value: 0.125, numFmt: "#,##0.0%" })
  expect(cell(sheet, "D3")).toEqual({ value: 0, numFmt: "#,##0%" })
  expect(cell(sheet, "E2")).toEqual({
    value: new Date(Date.UTC(2024, 2, 5)),
    numFmt: 'mmm d", "yyyy',
  })
  expect(cell(sheet, "F2").value).toBe(true)
  expect(cell(sheet, "F3").value).toBe(false)
})

test("keeps column widths and freezes the header rows and start-pinned columns", async () => {
  const grid = await gridOf({
    columns: columns.slice(0, 3),
    state: {
      columnSizing: { name: 215, price: 75 },
      columnPinning: { start: ["name"], end: [] },
    },
  })

  const sheet = await readBack(await exportToExcel(grid.current))

  expect(sheet.getColumn(1).width).toBe(30)
  expect(sheet.getColumn(2).width).toBe(10)
  expect(sheet.views[0]).toMatchObject({
    state: "frozen",
    xSplit: 1,
    ySplit: 1,
  })
  expect(sheet.getCell("A1").font?.bold).toBe(true)
})

test("Column Groups become merged header cells above the column headers", async () => {
  const grid = await gridOf({
    columns: [
      { accessorKey: "name", header: "Name" },
      {
        id: "pricing",
        header: "Pricing",
        columns: [
          { accessorKey: "price", header: "Price", dataType: "currency" },
          { accessorKey: "discount", header: "Discount", dataType: "percent" },
        ],
      },
      { accessorKey: "stock", header: "Stock", dataType: "number" },
    ],
  })

  const sheet = await readBack(await exportToExcel(grid.current))

  expect(sheet.getRow(1).values).toEqual([
    undefined,
    "Name",
    "Pricing",
    "Pricing",
    "Stock",
  ])
  expect(sheet.getRow(2).values).toEqual([
    undefined,
    "Name",
    "Price",
    "Discount",
    "Stock",
  ])
  expect(sheet.getCell("C1").isMerged).toBe(true)
  expect(sheet.getCell("C1").master.address).toBe("B1")
  expect(sheet.getCell("A2").master.address).toBe("A1")
  expect(sheet.getCell("D2").master.address).toBe("D1")
  expect(sheet.getCell("B2").isMerged).toBe(false)
  expect(sheet.getCell("A3").value).toBe("Red Lamp")
  expect(sheet.views[0]).toMatchObject({ ySplit: 2 })
})

interface Order {
  id: string
  region: string
  product: string
  amount: number
}

const orders: Order[] = [
  { id: "o1", region: "North", product: "Lamp", amount: 10 },
  { id: "o2", region: "South", product: "Chair", amount: 20 },
  { id: "o3", region: "North", product: "Desk", amount: 30 },
]

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "amount", header: "Amount", dataType: "number" },
]

test("Group Rows become outline levels, with collapsed groups' rows hidden", async () => {
  const grid = await gridOf<Order>({
    data: orders,
    columns: orderColumns,
    state: { grouping: ["region"], expanded: { "region:North": true } },
  })

  const sheet = await readBack(await exportToExcel(grid.current))

  const rows = [2, 3, 4, 5, 6].map((index) => {
    const row = sheet.getRow(index)
    return {
      values: row.values,
      outlineLevel: row.outlineLevel,
      hidden: row.hidden,
    }
  })
  expect(rows).toEqual([
    {
      values: [undefined, "North (2)", undefined, 40],
      outlineLevel: 0,
      hidden: false,
    },
    {
      values: [undefined, "North", "Lamp", 10],
      outlineLevel: 1,
      hidden: false,
    },
    {
      values: [undefined, "North", "Desk", 30],
      outlineLevel: 1,
      hidden: false,
    },
    {
      values: [undefined, "South (1)", undefined, 20],
      outlineLevel: 0,
      hidden: false,
    },
    {
      values: [undefined, "South", "Chair", 20],
      outlineLevel: 1,
      hidden: true,
    },
  ])
  expect(sheet.getRow(2).font?.bold).toBe(true)
  expect(sheet.properties.outlineLevelRow).toBe(1)
  expect(sheet.properties.outlineProperties).toMatchObject({
    summaryBelow: false,
  })
})

test("Group Rows write their Aggregations, typed like the column", async () => {
  const grid = await gridOf<Order>({
    data: orders,
    columns: [
      orderColumns[0]!,
      { ...orderColumns[1]!, aggregationFn: "count" },
      {
        accessorKey: "amount",
        header: "Amount",
        dataType: "currency",
        aggregationFn: "sum",
      },
    ],
    state: { grouping: ["region"], expanded: true },
  })

  const sheet = await readBack(await exportToExcel(grid.current))
  expect(sheet.getRow(2).values).toEqual([undefined, "North (2)", 2, 40])
  expect(cell(sheet, "B2").numFmt).toBeUndefined()
  expect(cell(sheet, "C2").numFmt).toBe("$#,##0.00")
  expect(cell(sheet, "C2").numFmt).toBe(cell(sheet, "C3").numFmt)
  expect(sheet.getRow(5).values).toEqual([undefined, "South (1)", 1, 20])

  const formatted = await readBack(
    await exportToExcel(grid.current, { values: "formatted" })
  )
  expect(formatted.getRow(2).values).toEqual([
    undefined,
    "North (2)",
    "2",
    "$40.00",
  ])
})

test("formatted values write the text the cells show, in the grid's locale", async () => {
  const grid = await gridOf({
    locale: "de-DE",
    columns: [
      { accessorKey: "name", header: "Name" },
      {
        accessorKey: "price",
        header: "Price",
        dataType: "currency",
        formatOptions: { currency: "EUR" },
      },
    ],
  })

  const typed = await readBack(await exportToExcel(grid.current))
  const formatted = await readBack(
    await exportToExcel(grid.current, {
      values: "formatted",
      sheetName: "Prices",
    })
  )

  expect(cell(typed, "B2")).toEqual({
    value: 1234.5,
    numFmt: '#,##0.00"\u00a0€"',
  })
  expect(formatted.name).toBe("Prices")
  expect(String(formatted.getCell("B2").value).replace(/\s/g, " ")).toBe(
    "1.234,50 €"
  )
})

test("exports the selected rows only", async () => {
  const grid = await gridOf({
    enableRowSelection: true,
    state: { rowSelection: { p2: true } },
  })

  const sheet = await readBack(
    await exportToExcel(grid.current, { rows: "selected", columnIds: ["name"] })
  )

  expect(sheet.getSheetValues().slice(1)).toEqual([
    [undefined, "Name"],
    [undefined, "Quiet Chair"],
  ])
})

test("datetime columns keep their time in the grid's wall-clock time", async () => {
  const grid = await gridOf({
    data: [{ id: "1", at: new Date(2024, 2, 5, 15, 4) }],
    columns: [{ accessorKey: "at", header: "At", dataType: "datetime" }],
  })

  const sheet = await readBack(await exportToExcel(grid.current))

  expect(cell(sheet, "A2")).toEqual({
    value: new Date(Date.UTC(2024, 2, 5, 15, 4)),
    numFmt: 'mmm d", "yyyy", "h:mm AM/PM',
  })
})

interface Download {
  fileName: string
  type: string
  bytes: Uint8Array<ArrayBuffer>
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
        blob.arrayBuffer().then((buffer) => ({
          fileName: this.download,
          type: blob.type,
          bytes: new Uint8Array(buffer),
        }))
      )
    }
  })
  return downloads
}

afterEach(() => {
  vi.restoreAllMocks()
})

test("the ready-made grid's export menu downloads an Excel file", async () => {
  const downloads = captureDownloads()
  const screen = await render(
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      locale="en-US"
      enableRowSelection
      excelExport={(grid, options) =>
        downloadExcel(grid, { ...options, fileName: "products.xlsx" })
      }
      style={{ height: 300, width: 600 }}
    />
  )

  await screen.getByRole("button", { name: "Export" }).click()
  const excel = screen.getByRole("group", { name: "Export to Excel" })
  await expect
    .element(excel.getByRole("menuitem", { name: /Selected rows/ }))
    .toHaveAttribute("aria-disabled", "true")
  await expect
    .element(screen.getByRole("group", { name: "Export to CSV" }))
    .not.toBeInTheDocument()
  await excel.getByRole("menuitem", { name: /Visible rows/ }).click()

  await expect.poll(() => downloads.length).toBe(1)
  const [download] = await Promise.all(downloads)
  expect(download?.fileName).toBe("products.xlsx")
  expect(download?.type).toBe(
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  )
  const sheet = await readBack(download!.bytes)
  expect(sheet.getColumn(1).values).toEqual([
    undefined,
    "Name",
    "Red Lamp",
    "Quiet Chair",
  ])
})

test("the export menu block offers CSV and Excel beside a hand-built grid", async () => {
  const downloads = captureDownloads()
  function Grid() {
    const grid = useDataGrid({
      data: products,
      columns,
      getRowId: (product) => product.id,
      locale: "en-US",
      text: { excelExportHeading: "Excel" },
    })
    return (
      <>
        <DataGridExportMenu
          grid={grid}
          scopes={["all"]}
          excel={(grid, options) =>
            downloadExcel(grid, { ...options, columnIds: ["price"] })
          }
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
    .element(screen.getByRole("group", { name: "Export to CSV" }))
    .toBeInTheDocument()
  await screen
    .getByRole("group", { name: "Excel" })
    .getByRole("menuitem", { name: /All rows/ })
    .click()

  await expect.poll(() => downloads.length).toBe(1)
  const [download] = await Promise.all(downloads)
  expect(download?.fileName).toBe("export.xlsx")
  const sheet = await readBack(download!.bytes)
  expect(sheet.getColumn(1).values).toEqual([undefined, "Price", 1234.5, 120])
})
