import type { RowData } from "@tanstack/react-table"
import type * as ExcelJsModule from "exceljs"
import type { Alignment, Workbook } from "exceljs"

import { downloadFile } from "@/headless/download-file"
import { getExcelSheet, type ExcelExportOptions } from "@/headless/excel-sheet"
import type { DataGridInstance } from "@/headless/features"

export interface ExcelDownloadOptions extends ExcelExportOptions {
  /** `"export.xlsx"` when omitted. */
  fileName?: string
}

type ExcelJs = typeof ExcelJsModule

export async function loadExcelJs(): Promise<ExcelJs> {
  const module = (await import("exceljs")) as ExcelJs & { default?: ExcelJs }
  return module.default ?? module
}

const headerFill = "FFF3F4F6"
const borderColor = "FFD1D5DB"

/** Builds an ExcelJS workbook from the grid; add sheets or styles before writing it. */
export async function createExcelWorkbook<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  options: ExcelExportOptions = {}
): Promise<Workbook> {
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  const { name, columns, rows, headerRowCount, merges, frozen } = getExcelSheet(
    grid,
    options
  )
  const sheet = workbook.addWorksheet(name, {
    views:
      frozen.rows || frozen.columns
        ? [{ state: "frozen", xSplit: frozen.columns, ySplit: frozen.rows }]
        : [],
  })
  columns.forEach(({ width }, index) => {
    sheet.getColumn(index + 1).width = width
  })

  const alignments = columns.map(
    ({ align, wrap }): Partial<Alignment> | undefined =>
      align || wrap
        ? {
            horizontal: align,
            vertical: wrap ? "top" : undefined,
            wrapText: wrap || undefined,
          }
        : undefined
  )
  rows.forEach(({ kind, cells, level, hidden }, rowIndex) => {
    const excelRow = sheet.getRow(rowIndex + 1)
    cells.forEach(({ value, format }, columnIndex) => {
      const target = excelRow.getCell(columnIndex + 1)
      target.value = value
      if (format) target.numFmt = format
      const alignment = alignments[columnIndex]
      if (alignment && kind !== "header") target.alignment = alignment
    })
    if (level) excelRow.outlineLevel = level
    if (hidden) excelRow.hidden = true
    if (kind === "group") excelRow.font = { bold: true }
  })

  for (const { row, column, rowSpan, columnSpan } of merges) {
    sheet.mergeCells(row + 1, column + 1, row + rowSpan, column + columnSpan)
  }
  for (let row = 1; row <= headerRowCount; row++) {
    sheet.getRow(row).eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { bold: true }
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: headerFill },
      }
      cell.border = { bottom: { style: "thin", color: { argb: borderColor } } }
      cell.alignment = {
        vertical: "middle",
        horizontal: row < headerRowCount ? "center" : undefined,
      }
    })
  }

  const outlineLevel = rows.reduce((most, row) => Math.max(most, row.level), 0)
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
