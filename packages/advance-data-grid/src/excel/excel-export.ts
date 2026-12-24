import type { RowData } from "@tanstack/react-table"
import type * as ExcelJsModule from "exceljs"
import type { Alignment, CellValue, Workbook, Worksheet } from "exceljs"

import type { FormatOptions } from "@/headless/data-types"
import { downloadFile } from "@/headless/download-file"
import {
  getExportHeaderRows,
  getExportColumns,
  getExportRows,
  type ExportHeaderCell,
  type ExportOptions,
} from "@/headless/export-table"
import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import { excelDateFormat, excelNumberFormat } from "@/excel/number-format"

export interface ExcelExportOptions extends Omit<ExportOptions, "values"> {
  /** `"typed"` writes numbers, dates and booleans with Excel number formats that match the grid; `"formatted"` writes the text the cells show. `"typed"` when omitted. */
  values?: "typed" | "formatted"
  /** `"Sheet1"` when omitted. */
  sheetName?: string
}

export interface ExcelDownloadOptions extends ExcelExportOptions {
  /** `"export.xlsx"` when omitted. */
  fileName?: string
}

type ExcelJs = typeof ExcelJsModule

export async function loadExcelJs(): Promise<ExcelJs> {
  const module = (await import("exceljs")) as ExcelJs & { default?: ExcelJs }
  return module.default ?? module
}

interface ExcelCell {
  value: CellValue
  numFmt?: string
}

const maxOutlineLevel = 7
const headerFill = "FFF3F4F6"
const borderColor = "FFD1D5DB"

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === ""

// Excel has no time zones: write the wall-clock time the grid shows.
export const wallClock = (date: Date) =>
  new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds()
    )
  )

function getTypedCell<TData extends RowData>(
  row: GridRow<TData>,
  column: GridColumn<TData>,
  value: unknown,
  locale: string | undefined
): ExcelCell {
  const text = (): ExcelCell => ({
    value: row.getAllCellsByColumnId()[column.id]?.getFormattedValue() ?? null,
  })
  const definition = column.getDataTypeDefinition()
  if (!definition.exportAs) return text()
  if (isBlank(value)) return { value: null }
  const options: FormatOptions = {
    ...definition.intlOptions,
    ...column.columnDef.formatOptions,
  }
  switch (definition.exportAs) {
    case "number": {
      const number = Number(value)
      if (Number.isNaN(number)) return text()
      return {
        value: number,
        numFmt:
          definition.excelFormat ?? excelNumberFormat(number, locale, options),
      }
    }
    case "date": {
      const date =
        value instanceof Date ? value : new Date(value as string | number)
      if (Number.isNaN(date.getTime())) return text()
      return {
        value: wallClock(date),
        numFmt: definition.excelFormat ?? excelDateFormat(locale, options),
      }
    }
    case "boolean":
      return { value: Boolean(value) }
  }
}

// A Group Row's Aggregation: typed when it has the column's type, else as the grid shows it.
function getAggregatedCell<TData extends RowData>(
  row: GridRow<TData>,
  column: GridColumn<TData>,
  value: unknown,
  values: ExcelExportOptions["values"],
  locale: string | undefined
): ExcelCell {
  if (value == null) return { value: null }
  const text: ExcelCell = { value: column.formatAggregationValue(value) }
  const scalar = typeof value !== "object" || value instanceof Date
  if (values === "formatted" || !scalar) return text
  const name = column.getAggregationName()
  const dataType = name
    ? column.table.getAggregationFn(name)?.dataType
    : undefined
  if (dataType && dataType !== column.columnDef.dataType) {
    return typeof value === "number" ? { value } : text
  }
  const typed = getTypedCell(row, column, value, locale)
  return typeof typed.value === "string" ? text : typed
}

function getExcelCell<TData extends RowData>(
  row: GridRow<TData>,
  column: GridColumn<TData>,
  values: ExcelExportOptions["values"],
  locale: string | undefined
): ExcelCell {
  const cell = row.getAllCellsByColumnId()[column.id]
  if (!cell) return { value: null }
  if (row.getIsGrouped()) {
    if (cell.getIsAggregated()) {
      return getAggregatedCell(row, column, cell.getValue(), values, locale)
    }
    if (!cell.getIsGrouped()) return { value: null }
    return {
      value: `${cell.getFormattedValue()} (${row.getGroupChildCount()})`,
    }
  }
  if (values === "formatted") return { value: cell.getFormattedValue() }
  return getTypedCell(row, column, cell.getValue(), locale)
}

interface SheetRow<TData extends RowData> {
  row: GridRow<TData>
  hidden: boolean
}

function getSheetRows<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  scope: ExportOptions["rows"] = "visible"
): SheetRow<TData>[] {
  if (
    scope !== "visible" ||
    !(grid.getIsRowGrouping() || grid.getIsTreeData())
  ) {
    return getExportRows(grid, scope).map((row) => ({ row, hidden: false }))
  }
  // Rows under collapsed groups are kept as hidden rows so Excel's outline can expand them.
  const sheetRows: SheetRow<TData>[] = []
  const walk = (rows: GridRow<TData>[], hidden: boolean) => {
    for (const row of rows) {
      sheetRows.push({ row, hidden })
      walk(row.subRows, hidden || !row.getIsExpanded())
    }
  }
  walk(grid.getPreExpandedRowModel().rows, false)
  return sheetRows
}

function writeHeaderRows(sheet: Worksheet, headerRows: ExportHeaderCell[][]) {
  const leafLevel = headerRows.length - 1
  const isPlaceholder = (level: number, index: number) =>
    headerRows[level]?.some(
      (cell) =>
        cell.columnId === null &&
        cell.start <= index &&
        index < cell.start + cell.span
    ) ?? false

  headerRows.forEach((cells, level) => {
    const excelRow = sheet.getRow(level + 1)
    for (const cell of cells) {
      const target = excelRow.getCell(cell.start + 1)
      target.value = cell.label || null
      if (cell.span > 1) {
        sheet.mergeCells(
          level + 1,
          cell.start + 1,
          level + 1,
          cell.start + cell.span
        )
      }
    }
  })

  // A column header with no Column Group above it spans up, as in the grid.
  headerRows[leafLevel]?.forEach((cell) => {
    let top = leafLevel
    while (top > 0 && isPlaceholder(top - 1, cell.start)) top--
    if (top === leafLevel) return
    sheet.getRow(top + 1).getCell(cell.start + 1).value = cell.label
    sheet.mergeCells(top + 1, cell.start + 1, leafLevel + 1, cell.start + 1)
  })

  for (let level = 0; level < headerRows.length; level++) {
    sheet.getRow(level + 1).eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { bold: true }
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: headerFill },
      }
      cell.border = { bottom: { style: "thin", color: { argb: borderColor } } }
      cell.alignment = {
        vertical: "middle",
        horizontal: level < leafLevel ? "center" : undefined,
      }
    })
  }
}

/** Builds an ExcelJS workbook from the grid; add sheets or styles before writing it. */
export async function createExcelWorkbook<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  options: ExcelExportOptions = {}
): Promise<Workbook> {
  const { values = "typed", sheetName = "Sheet1", ...exportOptions } = options
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  const columns = getExportColumns(grid, exportOptions)
  const headerRows = getExportHeaderRows(columns, exportOptions)
  const rows = getSheetRows(grid, options.rows)
  const startPinned = columns.filter(
    (column) => column.getIsPinned() === "start"
  ).length
  const sheet = workbook.addWorksheet(sheetName, {
    views:
      headerRows.length || startPinned
        ? [{ state: "frozen", xSplit: startPinned, ySplit: headerRows.length }]
        : [],
  })
  const locale = grid.getLocale()

  columns.forEach((column, index) => {
    sheet.getColumn(index + 1).width =
      Math.round(((Math.max(column.getSize(), 12) - 5) / 7) * 100) / 100
  })
  writeHeaderRows(sheet, headerRows)

  const alignments = columns.map((column): Partial<Alignment> | undefined => {
    const end = column.getDataTypeDefinition().align === "end"
    const wrap = column.getWrapsText()
    if (!end && !wrap) return undefined
    return {
      horizontal: end ? "right" : undefined,
      vertical: wrap ? "top" : undefined,
      wrapText: wrap || undefined,
    }
  })

  let outlineLevel = 0
  rows.forEach(({ row, hidden }, index) => {
    const excelRow = sheet.getRow(headerRows.length + index + 1)
    columns.forEach((column, columnIndex) => {
      const { value, numFmt } = getExcelCell(row, column, values, locale)
      const target = excelRow.getCell(columnIndex + 1)
      target.value = value
      if (numFmt) target.numFmt = numFmt
      const alignment = alignments[columnIndex]
      if (alignment) target.alignment = alignment
    })
    const level = Math.min(row.depth, maxOutlineLevel)
    if (level) excelRow.outlineLevel = level
    if (hidden) excelRow.hidden = true
    if (row.getIsGrouped()) excelRow.font = { bold: true }
    outlineLevel = Math.max(outlineLevel, level)
  })
  if (outlineLevel) {
    sheet.properties.outlineLevelRow = outlineLevel
    sheet.properties.outlineProperties = {
      summaryBelow: false,
      summaryRight: false,
    }
  }
  return workbook
}

/** The grid as .xlsx file bytes. */
export async function exportToExcel<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  options: ExcelExportOptions = {}
): Promise<Uint8Array<ArrayBuffer>> {
  const workbook = await createExcelWorkbook(grid, options)
  return new Uint8Array(await workbook.xlsx.writeBuffer())
}

export async function downloadExcel<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  { fileName = "export.xlsx", ...options }: ExcelDownloadOptions = {}
): Promise<void> {
  saveExcel(await exportToExcel(grid, options), fileName)
}

export function saveExcel(bytes: Uint8Array<ArrayBuffer>, fileName: string) {
  downloadFile(
    new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    fileName
  )
}
