import type { RowData } from "@tanstack/react-table"

import {
  getExportTable,
  getExportValue,
  getShownValue,
  type ExportOptions,
  type ExportValue,
} from "@/headless/export-table"
import { downloadFile } from "@/headless/download-file"
import type { DataGridInstance } from "@/headless/features"

export interface CsvExportOptions extends ExportOptions {
  /** `","` when omitted. */
  delimiter?: string
  /** `"\r\n"` (RFC 4180) when omitted. */
  lineEnding?: "\r\n" | "\n"
  /** Prefixes text starting with `=`, `+`, `-`, `@`, tab or CR with `'` so spreadsheets don't run it; true when omitted. */
  escapeFormulas?: boolean
}

export interface CsvDownloadOptions extends CsvExportOptions {
  /** `"export.csv"` when omitted. */
  fileName?: string
  /** Starts the file with a UTF-8 byte order mark so Excel reads accents; true when omitted. */
  byteOrderMark?: boolean
}

const formulaStart = /^[=+\-@\t\r]/

function toText(value: ExportValue): string {
  if (value === null) return ""
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString()
  }
  return String(value)
}

function quote(text: string, delimiter: string) {
  return text.includes(delimiter) ||
    /["\r\n]/.test(text) ||
    text !== text.trim()
    ? `"${text.replaceAll('"', '""')}"`
    : text
}

/** One CSV field, quoted when needed. */
export function csvField(
  text: string,
  delimiter: string,
  escapeFormulas: boolean
) {
  return quote(
    escapeFormulas && formulaStart.test(text) ? `'${text}` : text,
    delimiter
  )
}

export function exportToCsv<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  options: CsvExportOptions = {}
): string {
  const {
    delimiter = ",",
    lineEnding = "\r\n",
    escapeFormulas = true,
    values = "formatted",
  } = options
  const { columns, headerRows, rows } = getExportTable(grid, options)
  const line = (cells: string[]) =>
    cells.map((cell) => quote(cell, delimiter)).join(delimiter)

  const lines = headerRows.map((cells) =>
    line(
      cells.flatMap((cell) => [
        cell.label,
        ...Array<string>(cell.span - 1).fill(""),
      ])
    )
  )
  for (const row of rows) {
    lines.push(
      line(
        columns.map((column) => {
          const text = toText(getExportValue(row, column, values))
          const isText = typeof getShownValue(row, column) === "string"
          return escapeFormulas && isText && formulaStart.test(text)
            ? `'${text}`
            : text
        })
      )
    )
  }
  return lines.join(lineEnding)
}

export function downloadCsv<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  {
    fileName = "export.csv",
    byteOrderMark = true,
    ...options
  }: CsvDownloadOptions = {}
): void {
  const csv = exportToCsv(grid, options)
  const blob = new Blob([byteOrderMark ? `\uFEFF${csv}` : csv], {
    type: "text/csv;charset=utf-8",
  })
  downloadFile(blob, fileName)
}
