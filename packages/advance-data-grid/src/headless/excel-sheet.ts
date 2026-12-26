import type { RowData } from "@tanstack/react-table"

import type { FormatOptions } from "@/headless/data-types"
import { excelDateFormat, excelNumberFormat } from "@/headless/excel-format"
import {
  getExportColumns,
  getExportHeaderRows,
  getExportRows,
  type ExportHeaderCell,
  type ExportOptions,
  type ExportValue,
} from "@/headless/export-table"
import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import { readDate } from "@/headless/locale-dates"

export interface ExcelExportOptions extends Omit<ExportOptions, "values"> {
  /** `"typed"` writes numbers, dates and booleans with Excel number formats that match the grid; `"formatted"` writes the text the cells show. `"typed"` when omitted. */
  values?: "typed" | "formatted"
  /** `"Sheet1"` when omitted. */
  sheetName?: string
}

export interface ExcelSheetColumn {
  id: string
  /** In characters, the unit Excel uses. */
  width: number
  /** `"right"` for numbers and other end-aligned columns. */
  align?: "right"
  /** Whether long text wraps. */
  wrap: boolean
}

export interface ExcelSheetCell {
  /** A date holds the wall-clock time the grid shows as UTC, because Excel has no time zones. */
  value: ExportValue
  /** The Excel number format, such as `"$#,##0.00"`. */
  format?: string
}

export interface ExcelSheetRow {
  /** `"group"` is a Group Row. */
  kind: "header" | "group" | "data"
  /** One for every column. */
  cells: ExcelSheetCell[]
  /** The outline level, from 0 to 7. */
  level: number
  /** True under a collapsed row, so that Excel's outline can expand it. */
  hidden: boolean
}

/** Cells shown as one; the top left cell holds the value. Indexes start at 0. */
export interface ExcelSheetMerge {
  row: number
  column: number
  rowSpan: number
  columnSpan: number
}

/** A grid as one worksheet, for any library that writes .xlsx files. */
export interface ExcelSheet {
  name: string
  columns: ExcelSheetColumn[]
  /** The header rows first. */
  rows: ExcelSheetRow[]
  headerRowCount: number
  merges: ExcelSheetMerge[]
  /** How many rows at the top and columns at the start stay in view. */
  frozen: { rows: number; columns: number }
}

const maxOutlineLevel = 7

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
): ExcelSheetCell {
  const text = (): ExcelSheetCell => ({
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
        format:
          definition.excelFormat ?? excelNumberFormat(number, locale, options),
      }
    }
    case "date": {
      const date = readDate(value)
      if (!date) return text()
      return {
        value: wallClock(date),
        format: definition.excelFormat ?? excelDateFormat(locale, options),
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
): ExcelSheetCell {
  if (value == null) return { value: null }
  const text: ExcelSheetCell = { value: column.formatAggregationValue(value) }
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
): ExcelSheetCell {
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

function getHeader(headerRows: ExportHeaderCell[][], columnCount: number) {
  const rows = headerRows.map((): ExcelSheetRow => ({
    kind: "header",
    cells: Array.from({ length: columnCount }, () => ({ value: null })),
    level: 0,
    hidden: false,
  }))
  const merges: ExcelSheetMerge[] = []
  const leafLevel = headerRows.length - 1
  const isPlaceholder = (level: number, index: number) =>
    headerRows[level]?.some(
      (cell) =>
        cell.columnId === null &&
        cell.start <= index &&
        index < cell.start + cell.span
    ) ?? false

  headerRows.forEach((cells, level) => {
    for (const { label, start, span } of cells) {
      let top = level
      // A column header with no Column Group above it spans up, as in the grid.
      if (level === leafLevel) {
        while (top > 0 && isPlaceholder(top - 1, start)) top--
      }
      if (label) rows[top]!.cells[start] = { value: label }
      if (span > 1 || top < level) {
        merges.push({
          row: top,
          column: start,
          rowSpan: level - top + 1,
          columnSpan: span,
        })
      }
    }
  })
  return { rows, merges }
}

/** The grid as plain worksheet data: values, number formats, widths, merged headers and outline levels. Pass it to any library that writes .xlsx files. */
export function getExcelSheet<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  options: ExcelExportOptions = {}
): ExcelSheet {
  const { values = "typed", sheetName = "Sheet1", ...exportOptions } = options
  const columns = getExportColumns(grid, exportOptions)
  const headerRows = getExportHeaderRows(columns, exportOptions)
  const header = getHeader(headerRows, columns.length)
  const locale = grid.getLocale()
  return {
    name: sheetName,
    columns: columns.map((column) => ({
      id: column.id,
      width: Math.round(((Math.max(column.getSize(), 12) - 5) / 7) * 100) / 100,
      align:
        column.getDataTypeDefinition().align === "end" ? "right" : undefined,
      wrap: column.getWrapsText(),
    })),
    rows: [
      ...header.rows,
      ...getSheetRows(grid, options.rows).map(
        ({ row, hidden }): ExcelSheetRow => ({
          kind: row.getIsGrouped() ? "group" : "data",
          cells: columns.map((column) =>
            getExcelCell(row, column, values, locale)
          ),
          level: Math.min(row.depth, maxOutlineLevel),
          hidden,
        })
      ),
    ],
    headerRowCount: headerRows.length,
    merges: header.merges,
    frozen: {
      rows: headerRows.length,
      columns: columns.filter((column) => column.getIsPinned() === "start")
        .length,
    },
  }
}
