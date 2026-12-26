"use client"

import {
  getExcelSheet,
  type DataGridColumnDef,
  type DataGridInstance,
  type ExcelExportOptions,
} from "@prt-ts/advance-data-grid/headless"
import type { DataGridExcelExport } from "@prt-ts/advance-data-grid"
import { downloadExcel } from "@prt-ts/advance-data-grid/excel"
import { makeSampleRows, type SampleRow } from "@workspace/sample-data"
import { useMemo, useState } from "react"
import type { Row } from "write-excel-file/browser"

import { Controls, DataGrid, Field, Note, Page, Select } from "@/examples/ui"

const columns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110, enableGrouping: false },
  { accessorKey: "product", header: "Product", size: 180 },
  {
    id: "pricing",
    header: "Pricing",
    columns: [
      { accessorKey: "quantity", header: "Quantity", dataType: "number" },
      { accessorKey: "price", header: "Price", dataType: "currency" },
      { accessorKey: "discount", header: "Discount", dataType: "percent" },
    ],
  },
  {
    id: "fulfilment",
    header: "Fulfilment",
    columns: [
      { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
      {
        accessorKey: "updatedAt",
        header: "Updated",
        dataType: "datetime",
        size: 200,
      },
      { accessorKey: "inStock", header: "In stock", dataType: "boolean" },
      { accessorKey: "status", header: "Status", dataType: "select" },
    ],
  },
]

async function writeWithAnotherLibrary(
  grid: DataGridInstance<SampleRow, unknown>,
  options: ExcelExportOptions
) {
  const sheet = getExcelSheet(grid, options)
  const data = sheet.rows
    // this library can't write collapsible groups
    .filter((row) => !row.hidden)
    .map(({ kind, cells }) =>
      cells.map(({ value, format }, index) =>
        value === null
          ? null
          : {
              value,
              format,
              align: sheet.columns[index]?.align,
              fontWeight: kind === "data" ? undefined : "bold",
            }
      )
    ) as Row[]
  for (const { row, column, rowSpan, columnSpan } of sheet.merges) {
    data[row]![column] = Object.assign(data[row]![column] ?? {}, {
      rowSpan,
      columnSpan,
    })
  }
  const { default: writeExcelFile } = await import("write-excel-file/browser")
  await writeExcelFile(data, {
    sheet: sheet.name,
    columns: sheet.columns,
    stickyRowsCount: sheet.frozen.rows,
    stickyColumnsCount: sheet.frozen.columns,
  }).toFile("orders.xlsx")
}

export function ExcelExportExample() {
  const rows = useMemo(() => makeSampleRows(5_000), [])
  const [values, setValues] = useState<ExcelExportOptions["values"]>("typed")
  const [library, setLibrary] = useState("exceljs")
  const [exporting, setExporting] = useState(false)

  const excelExport: DataGridExcelExport<SampleRow> = async (grid, options) => {
    setExporting(true)
    try {
      await (library === "exceljs"
        ? downloadExcel(grid, { ...options, values, fileName: "orders.xlsx" })
        : writeWithAnotherLibrary(grid, { ...options, values }))
    } finally {
      setExporting(false)
    }
  }

  return (
    <Page>
      <Controls>
        <Field>
          Excel values
          <Select
            value={values}
            onChange={(event) =>
              setValues(event.target.value as ExcelExportOptions["values"])
            }
          >
            <option value="typed">Typed, with number formats</option>
            <option value="formatted">Text as displayed</option>
          </Select>
        </Field>
        <Field>
          Library
          <Select
            value={library}
            onChange={(event) => setLibrary(event.target.value)}
          >
            <option value="exceljs">exceljs, built in</option>
            <option value="write-excel-file">write-excel-file, your own</option>
          </Select>
        </Field>
        <Note aria-live="polite">
          {exporting
            ? "Writing the Excel file…"
            : "Group, resize or pin columns, then export: the file keeps them."}
        </Note>
      </Controls>
      <DataGrid
        aria-label="Sample orders"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowSelection
        groupPanel
        initialState={{
          grouping: ["status"],
          columnPinning: { start: ["id"], end: [] },
        }}
        csvExport={{ fileName: "orders.csv" }}
        excelExport={excelExport}
      />
    </Page>
  )
}
