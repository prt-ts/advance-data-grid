import type {
  CellSelectionBounds,
  CellSelectionState,
  RowData,
} from "@tanstack/react-table"
import { table_getCellSelectionBounds } from "@tanstack/react-table/static-functions"

import { formatColumnValue } from "@/headless/column-data-type-feature"
import { getExportHeaderLabel } from "@/headless/export-table"
import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"

export type DataGridChartType = "bar" | "line" | "area" | "pie" | "scatter"

export interface CellRangeChartColumn<TData extends RowData = RowData> {
  /** The column's id. */
  id: string
  /** The column's header text. */
  label: string
  column: GridColumn<TData>
}

export interface CellRangeChartSeries<
  TData extends RowData = RowData,
> extends CellRangeChartColumn<TData> {
  /** Formats a number with the column's data type. */
  format: (value: number) => string
}

export interface CellRangeChartPoint<TData extends RowData = RowData> {
  row: GridRow<TData>
  /** The category column's cell text, or the row number when there is no category column. */
  category: string
  /** One per series; null where the cell isn't selected or holds no number. */
  values: (number | null)[]
  /** One per series: the cell's text as the Grid shows it. */
  formattedValues: string[]
}

export interface CellRangeChartData<TData extends RowData = RowData> {
  /** The column that names each point; undefined when every selected column is a series. */
  category: CellRangeChartColumn<TData> | undefined
  /** The selected columns that hold numbers, in display order. */
  series: CellRangeChartSeries<TData>[]
  /** One per selected row, in display order, at most `maxPoints`. */
  points: CellRangeChartPoint<TData>[]
  /** Rows in the Cell Ranges; more than `points.length` when capped by `maxPoints`. */
  rowCount: number
}

export interface CellRangeChartOptions {
  /** Cell Ranges to chart instead of the Grid's current selection. */
  cellSelection?: CellSelectionState
  /** Column that names the points; null charts every number column against row numbers. Default: the first selected column without numbers. */
  categoryColumnId?: string | null
  /** Most rows to chart. Default 1000. */
  maxPoints?: number
}

type BoundsTable = Parameters<typeof table_getCellSelectionBounds>[0]

function getBounds(
  grid: DataGridInstance<RowData, unknown>,
  cellSelection: CellSelectionState
): CellSelectionBounds[] {
  // Stock bounds math, pointed at the given ranges instead of the selection state.
  const atoms = { ...grid.atoms, cellSelection: { get: () => cellSelection } }
  const table = Object.create(grid, { atoms: { value: atoms } })
  return table_getCellSelectionBounds(table as BoundsTable)
}

function mergeIntervals(bounds: CellSelectionBounds[]) {
  const sorted = bounds
    .map((bound): [number, number] => [bound.minRowIndex, bound.maxRowIndex])
    .sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const [min, max] of sorted) {
    const last = merged[merged.length - 1]
    if (last && min <= last[1] + 1) last[1] = Math.max(last[1], max)
    else merged.push([min, max])
  }
  return merged
}

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === ""

/** Splits the Cell Ranges into a category column and number series, one point per row. */
export function getCellRangeChartData<TData extends RowData>(
  grid: DataGridInstance<TData, unknown>,
  options: CellRangeChartOptions = {}
): CellRangeChartData<TData> | undefined {
  const anyGrid = grid as unknown as DataGridInstance<RowData, unknown>
  const { maxPoints = 1000 } = options
  if (!options.cellSelection && !anyGrid.getHasCellRange()) return undefined
  const cellSelection =
    options.cellSelection ?? anyGrid.atoms.cellSelection.get()
  const bounds = getBounds(anyGrid, cellSelection)
  if (!bounds.length) return undefined

  const columnIndexes = anyGrid.getCellSelectionColumnIndexes()
  const columns: GridColumn<TData>[] = []
  for (const column of grid.getAllLeafColumns()) {
    const index = columnIndexes[column.id]
    if (index !== undefined) columns[index] = column
  }
  const selectedColumns = columns.filter((_, index) =>
    bounds.some(
      (bound) => index >= bound.minColumnIndex && index <= bound.maxColumnIndex
    )
  )
  const isSelected = (rowIndex: number, columnIndex: number) =>
    bounds.some(
      (bound) =>
        rowIndex >= bound.minRowIndex &&
        rowIndex <= bound.maxRowIndex &&
        columnIndex >= bound.minColumnIndex &&
        columnIndex <= bound.maxColumnIndex
    )

  const rows = grid.getRowsInDisplayOrder()
  const intervals = mergeIntervals(bounds)
  let rowCount = 0
  const rowIndexes: number[] = []
  for (const [min, max] of intervals) {
    rowCount += max - min + 1
    for (let r = min; r <= max && rowIndexes.length < maxPoints; r++) {
      rowIndexes.push(r)
    }
  }

  const cellValues = rowIndexes.map((rowIndex) => {
    const cells = rows[rowIndex]?.getAllCellsByColumnId()
    return selectedColumns.map((column) => {
      const cell = cells?.[column.id] as
        | (NonNullable<typeof cells>[string] & { getIsCovered?: () => boolean })
        | undefined
      if (
        !cell ||
        !isSelected(rowIndex, columnIndexes[column.id]!) ||
        !cell.getCanSelect() ||
        cell.getIsCovered?.()
      ) {
        return undefined
      }
      return cell.getValue()
    })
  })
  const isNumber = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value)
  const numeric = selectedColumns.map((_, c) =>
    cellValues.some((values) => isNumber(values[c]))
  )

  let category: GridColumn<TData> | undefined
  if (options.categoryColumnId !== undefined) {
    category = options.categoryColumnId
      ? grid.getColumn(options.categoryColumnId)
      : undefined
  } else {
    category = selectedColumns.find(
      (_, c) => !numeric[c] && cellValues.some((values) => !isEmpty(values[c]))
    )
  }
  const seriesIndexes = selectedColumns
    .map((column, c) => (numeric[c] && column !== category ? c : -1))
    .filter((c) => c >= 0)
  if (!seriesIndexes.length) return undefined

  const locale = anyGrid.getLocale()
  const text = anyGrid.getText()
  const rowNumber = new Intl.NumberFormat(locale)
  const series = seriesIndexes.map((c): CellRangeChartSeries<TData> => {
    const column = selectedColumns[c]!
    const columnDef = column.columnDef as {
      dataType?: string
      formatOptions?: Intl.NumberFormatOptions
    }
    const type = anyGrid.getDataTypeDefinition(columnDef.dataType ?? "number")
    return {
      id: column.id,
      label: getExportHeaderLabel(column),
      column,
      format: (value) =>
        type.format(value, {
          locale,
          formatOptions: columnDef.formatOptions,
          text,
        }),
    }
  })

  const points = rowIndexes.map((rowIndex, p): CellRangeChartPoint<TData> => {
    const row = rows[rowIndex]! as unknown as GridRow<TData>
    const formatCell = (column: GridColumn<TData>, value: unknown) =>
      formatColumnValue(
        column as unknown as Parameters<typeof formatColumnValue>[0],
        row as unknown as Parameters<typeof formatColumnValue>[1],
        value
      )
    const values = seriesIndexes.map((c) => {
      const value = cellValues[p]![c]
      return isNumber(value) ? value : null
    })
    return {
      row,
      category: category
        ? formatCell(category, row.getValue(category.id))
        : rowNumber.format(rowIndex + 1),
      values,
      formattedValues: seriesIndexes.map((c, s) =>
        values[s] === null
          ? ""
          : formatCell(selectedColumns[c]!, cellValues[p]![c])
      ),
    }
  })

  return {
    category: category && {
      id: category.id,
      label: getExportHeaderLabel(category),
      column: category,
    },
    series,
    points,
    rowCount,
  }
}
