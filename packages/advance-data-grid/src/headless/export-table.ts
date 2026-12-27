import type { RowData } from "@tanstack/react-table"

import { isClientPaging } from "@/headless/client-paging-feature"
import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import { getShownCell } from "@/headless/group-tree-feature"

/** `"all"`: every row, including rows hidden by filters or collapsed parents, in data order; `"visible"`: the rows the user can scroll to, in display order (top pinned, centre, bottom pinned); `"selected"`: the selected rows. */
export type ExportRowScope = "all" | "visible" | "selected"

export interface ExportOptions {
  /** Which rows to export; `"visible"` when omitted. */
  rows?: ExportRowScope
  /** `"all"` includes hidden columns; `"visible"` when omitted. */
  columns?: "visible" | "all"
  /** Exports exactly these columns, in this order (overrides `columns`). */
  columnIds?: string[]
  /** `"formatted"` writes what the cell shows; `"raw"` writes the underlying value. */
  values?: "formatted" | "raw"
  /** Writes the header row; true when omitted. */
  includeHeaders?: boolean
  /** Writes one header row per Column Group level above the column headers; true when omitted. */
  includeColumnGroups?: boolean
}

/** One cell of a header row. Column Groups span the exported columns below them. */
export interface ExportHeaderCell {
  label: string
  /** The column or Column Group; null for an empty placeholder. */
  columnId: string | null
  /** Index of the first exported column under this cell. */
  start: number
  span: number
}

export type ExportValue = string | number | boolean | Date | null

export interface ExportTable<TData extends RowData> {
  columns: GridColumn<TData>[]
  /** Column Group levels first, column headers last; empty without headers. */
  headerRows: ExportHeaderCell[][]
  rows: GridRow<TData>[]
}

function getDisplayedRows<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>
): GridRow<TData>[] {
  // a paged Grid exports every page
  if (isClientPaging(grid)) return grid.getRowsInDisplayOrder()
  return [
    ...grid.getTopRows(),
    ...grid.getCenterRows(),
    ...grid.getBottomRows(),
  ]
}

export function getExportRows<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  scope: ExportRowScope = "visible"
): GridRow<TData>[] {
  if (scope === "visible") return getDisplayedRows(grid)
  const all = grid.getCoreRowModel().flatRows
  if (scope === "all") return all

  const model = grid.getRowSelectionModel()
  let selected: Set<string>
  if (model.kind === "rows") {
    selected = new Set(model.rowIds)
  } else {
    const except = new Set(model.exceptRowIds)
    const inScope =
      model.kind === "filtered" ? grid.getFilteredRowModel().flatRows : all
    selected = new Set(
      inScope
        .filter((row) => row.getCanSelect() && !except.has(row.id))
        .map((row) => row.id)
    )
  }
  const visible = getDisplayedRows(grid).filter((row) => selected.has(row.id))
  const shown = new Set(visible.map((row) => row.id))
  return [
    ...visible,
    ...all.filter((row) => selected.has(row.id) && !shown.has(row.id)),
  ]
}

export function getExportColumns<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  { columns = "visible", columnIds }: ExportOptions = {}
): GridColumn<TData>[] {
  if (columnIds) {
    return columnIds
      .map((id) => grid.getColumn(id))
      .filter((column): column is GridColumn<TData> => !!column)
  }
  const ordered =
    columns === "all"
      ? [
          ...grid.getStartLeafColumns(),
          ...grid.getCenterLeafColumns(),
          ...grid.getEndLeafColumns(),
        ]
      : [
          ...grid.getStartVisibleLeafColumns(),
          ...grid.getCenterVisibleLeafColumns(),
          ...grid.getEndVisibleLeafColumns(),
        ]
  // Columns without a value (row selection, drag handles) are not data.
  return ordered.filter((column) => column.accessorFn)
}

export function getExportHeaderLabel<TData extends RowData>(
  column: GridColumn<TData>
): string {
  const { header } = column.columnDef
  return typeof header === "string" ? header : column.id
}

function ancestors<TData extends RowData>(column: GridColumn<TData>) {
  const chain: GridColumn<TData>[] = []
  for (let parent = column.parent; parent; parent = parent.parent) {
    chain.unshift(parent)
  }
  return chain
}

export function getExportHeaderRows<TData extends RowData>(
  columns: GridColumn<TData>[],
  { includeHeaders = true, includeColumnGroups = true }: ExportOptions = {}
): ExportHeaderCell[][] {
  if (!includeHeaders) return []
  const leafRow = columns.map((column, start): ExportHeaderCell => ({
    label: getExportHeaderLabel(column),
    columnId: column.id,
    start,
    span: 1,
  }))
  if (!includeColumnGroups) return [leafRow]

  const chains = columns.map(ancestors)
  const depth = Math.max(0, ...chains.map((chain) => chain.length))
  const groupRows: ExportHeaderCell[][] = []
  for (let level = 0; level < depth; level++) {
    const cells: ExportHeaderCell[] = []
    chains.forEach((chain, start) => {
      const group = chain[level]
      const previous = cells[cells.length - 1]
      if (group && previous?.columnId === group.id) {
        previous.span++
        return
      }
      cells.push({
        label: group ? getExportHeaderLabel(group) : "",
        columnId: group?.id ?? null,
        start,
        span: 1,
      })
    })
    groupRows.push(cells)
  }
  return [...groupRows, leafRow]
}

/** Rows, columns and header rows chosen by the options; shared by CSV and Excel export. */
export function getExportTable<TData extends RowData, TSelected>(
  grid: DataGridInstance<TData, TSelected>,
  options: ExportOptions = {}
): ExportTable<TData> {
  const columns = getExportColumns(grid, options)
  return {
    columns,
    headerRows: getExportHeaderRows(columns, options),
    rows: getExportRows(grid, options.rows),
  }
}

/** The value behind what the cell shows, such as the group a tree's column names. */
export const getShownValue = <TData extends RowData>(
  row: GridRow<TData>,
  column: GridColumn<TData>
): unknown => getShownCell(row.getAllCellsByColumnId()[column.id])?.getValue()

export function getExportValue<TData extends RowData>(
  row: GridRow<TData>,
  column: GridColumn<TData>,
  values: ExportOptions["values"] = "formatted"
): ExportValue {
  const cell = row.getAllCellsByColumnId()[column.id]
  if (!cell) return null
  if (values === "formatted") return cell.getFormattedValue()
  const value = getShownValue(row, column)
  if (value === null || value === undefined) return null
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value instanceof Date
  ) {
    return value
  }
  if (typeof value === "bigint") return value.toString()
  return JSON.stringify(value)
}
