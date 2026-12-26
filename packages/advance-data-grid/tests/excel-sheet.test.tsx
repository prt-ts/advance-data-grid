import {
  getExcelSheet,
  useDataGrid,
  type DataGridColumnDef,
  type DataGridInstance,
  type DataGridOptions,
} from "@prt-ts/advance-data-grid/headless"
import ExcelJS from "exceljs"
import { expect, test } from "vitest"
import { renderHook } from "vitest-browser-react"
import writeExcelFile, { type Row } from "write-excel-file/browser"

interface Order {
  id: string
  region: string
  price: number
  due: Date
  paid: boolean
}

const orders: Order[] = [
  {
    id: "o1",
    region: "North",
    price: 1234.5,
    due: new Date(2024, 2, 5),
    paid: true,
  },
  {
    id: "o2",
    region: "South",
    price: 20,
    due: new Date(2024, 0, 9),
    paid: false,
  },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "region", header: "Region", size: 215 },
  {
    id: "payment",
    header: "Payment",
    columns: [
      { accessorKey: "price", header: "Price", dataType: "currency", size: 75 },
      { accessorKey: "due", header: "Due", dataType: "date" },
    ],
  },
  { accessorKey: "paid", header: "Paid", dataType: "boolean", wrapText: true },
]

async function gridOf(options: Partial<DataGridOptions<Order>> = {}) {
  const { result } = await renderHook(() =>
    useDataGrid<Order>({
      data: orders,
      columns,
      getRowId: (order) => order.id,
      locale: "en-US",
      ...options,
    })
  )
  return result.current
}

test("a grid becomes plain worksheet data", async () => {
  const grid = await gridOf({
    state: { columnPinning: { start: ["region"], end: [] } },
  })

  const sheet = getExcelSheet(grid, { sheetName: "Orders" })

  expect(sheet).toMatchObject({
    name: "Orders",
    headerRowCount: 2,
    frozen: { rows: 2, columns: 1 },
  })
  expect(sheet.columns.map(({ id }) => id)).toEqual([
    "region",
    "price",
    "due",
    "paid",
  ])
  expect(sheet.columns[0]).toMatchObject({ width: 30, wrap: false })
  expect(sheet.columns[1]).toMatchObject({ width: 10, align: "right" })
  expect(sheet.columns[3]?.wrap).toBe(true)
  expect(
    sheet.rows.map(({ kind, cells }) => [
      kind,
      ...cells.map(({ value }) => value),
    ])
  ).toEqual([
    ["header", "Region", "Payment", null, "Paid"],
    ["header", null, "Price", "Due", null],
    ["data", "North", 1234.5, new Date(Date.UTC(2024, 2, 5)), true],
    ["data", "South", 20, new Date(Date.UTC(2024, 0, 9)), false],
  ])
  expect(sheet.rows[2]?.cells.map(({ format }) => format)).toEqual([
    undefined,
    "$#,##0.00",
    'mmm d", "yyyy',
    undefined,
  ])
  expect(sheet.merges).toHaveLength(3)
  expect(sheet.merges).toEqual(
    expect.arrayContaining([
      { row: 0, column: 1, rowSpan: 1, columnSpan: 2 },
      { row: 0, column: 0, rowSpan: 2, columnSpan: 1 },
      { row: 0, column: 3, rowSpan: 2, columnSpan: 1 },
    ])
  )
})

test("rows under a collapsed group stay in the sheet, hidden one level down", async () => {
  const grid = await gridOf({
    state: { grouping: ["region"], expanded: { "region:North": true } },
  })

  const { rows } = getExcelSheet(grid)

  expect(
    rows
      .filter(({ kind }) => kind !== "header")
      .map(({ kind, level, hidden }) => ({ kind, level, hidden }))
  ).toEqual([
    { kind: "group", level: 0, hidden: false },
    { kind: "data", level: 1, hidden: false },
    { kind: "group", level: 0, hidden: false },
    { kind: "data", level: 1, hidden: true },
  ])
})

test("without headers only the chosen rows and columns are left", async () => {
  const grid = await gridOf({
    enableRowSelection: true,
    state: { rowSelection: { o2: true } },
  })

  const sheet = getExcelSheet(grid, {
    rows: "selected",
    columnIds: ["price"],
    values: "formatted",
    includeHeaders: false,
  })

  expect(sheet.rows).toEqual([
    { kind: "data", cells: [{ value: "$20.00" }], level: 0, hidden: false },
  ])
  expect(sheet).toMatchObject({ headerRowCount: 0, merges: [] })
})

function writeWithAnotherLibrary(grid: DataGridInstance<Order>) {
  const { name, columns, rows, merges, frozen } = getExcelSheet(grid)
  const data = rows
    .filter((row) => !row.hidden)
    .map(({ kind, cells }) =>
      cells.map(({ value, format }, index) =>
        value === null
          ? null
          : {
              value,
              format,
              align: columns[index]?.align,
              fontWeight: kind === "data" ? undefined : "bold",
            }
      )
    ) as Row[]
  for (const { row, column, rowSpan, columnSpan } of merges) {
    data[row]![column] = Object.assign(data[row]![column] ?? {}, {
      rowSpan,
      columnSpan,
    })
  }
  return writeExcelFile(data, {
    sheet: name,
    columns,
    stickyRowsCount: frozen.rows,
    stickyColumnsCount: frozen.columns,
  }).toArrayBuffer()
}

test("another library can write the sheet", async () => {
  const bytes = await writeWithAnotherLibrary(await gridOf())

  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  const sheet = workbook.worksheets[0]!
  expect(sheet.getCell("B3")).toMatchObject({
    value: 1234.5,
    numFmt: "$#,##0.00",
  })
  expect(sheet.getCell("C3").value).toEqual(new Date(Date.UTC(2024, 2, 5)))
  expect(sheet.getCell("C1").master.address).toBe("B1")
  expect(sheet.getCell("A2").master.address).toBe("A1")
  expect(sheet.views[0]).toMatchObject({ state: "frozen", ySplit: 2 })
})

test("the other library leaves out collapsed rows and keeps a merge without a label", async () => {
  const bytes = await writeWithAnotherLibrary(
    await gridOf({
      columns: [{ ...columns[0]!, header: "" }, ...columns.slice(1)],
      state: { grouping: ["region"], expanded: {} },
    })
  )

  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  const sheet = workbook.worksheets[0]!
  expect(sheet.getCell("A2").master.address).toBe("A1")
  expect(sheet.getColumn(1).values.slice(3)).toEqual(["North (1)", "South (1)"])
})
