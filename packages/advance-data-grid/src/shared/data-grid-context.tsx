"use client"

import type { RowData } from "@tanstack/react-table"
import { createContext, useContext } from "react"

import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { DataGridInstance, GridColumn } from "@/headless/features"
import type { GridCellSpanIndex } from "@/headless/merged-cells"
import type { NavigationMode } from "@/headless/row-navigation-feature"
import type { RowPlacement } from "@/headless/row-placement"
import type { ColumnWindow } from "@/shared/column-window"

export const cellPaddingInline = "var(--data-grid-cell-padding-inline, 12px)"

export type AnyDataGrid = DataGridInstance<RowData, unknown>

export const GridContext = createContext<AnyDataGrid | null>(null)
export type DataGridStripes = "columns" | "rows"
export const StripesContext = createContext<DataGridStripes | undefined>(
  undefined
)
/** Whether to stripe the column at `columnIndex`. */
export function useColumnStripe(columnIndex: number) {
  const striped =
    useContext(StripesContext) === "columns" && columnIndex % 2 === 1
  return striped || undefined
}

/** Whether to stripe the row at `rowIndex`. */
export function useRowStripe(rowIndex: number) {
  const striped = useContext(StripesContext) === "rows" && rowIndex % 2 === 1
  return striped || undefined
}

/** The options that change what every row draws; rows are memoized, so they read them here. */
export interface RowLook {
  wrapText?: boolean
  editorIcons?: string
  highlightRow?: boolean
  navigationMode?: NavigationMode
  /** Whether the host does something when a row is clicked. */
  opensRows?: boolean
}
export const RowLookContext = createContext<RowLook>({})
/** Row navigation: true in the row whose cells the user moves between. */
export const InRowContext = createContext(false)

/** The look the app's props ask for, for the Properties panel to show and replace. */
export interface PropertyDefaults {
  /** The Grid they belong to: a Grid in a Detail Row must not take its parent's. */
  grid: unknown
  striped?: DataGridStripes
  bordered?: boolean
  animate?: boolean
  /** Left out where the app places the part itself. */
  groupPanel?: boolean
  statusBar?: boolean
  pageSizeOptions?: number[]
  getElement?: () => HTMLElement | null
}
export const PropertyDefaultsContext = createContext<PropertyDefaults | null>(
  null
)

export const BorderedContext = createContext(false)
/** Whether a column's cells have a line at their end; the first end-pinned column draws the one before it. */
export function useCellBorder<TData extends RowData>(
  column: GridColumn<TData> | undefined
) {
  const bordered = useContext(BorderedContext)
  if (!bordered || !column) return undefined
  const besideEndPinned =
    !column.getIsPinned() &&
    column.getAfter("center") === 0 &&
    column.table.getEndTotalSize() > 0
  return !besideEndPinned || undefined
}

/** True for the `aside` of a `<DataGridRoot>`, which sits in a resizable panel group. */
export const ResizableAsideContext = createContext(false)
export const LayoutContext = createContext<DataGridVirtualizer<RowData> | null>(
  null
)

export interface RowPosition extends RowPlacement, ColumnWindow {
  columns: GridColumn<RowData>[]
  spanIndex: GridCellSpanIndex<RowData>
  /** The row sits in flow inside its Detail Row group, which is positioned and measured instead. */
  inDetailGroup?: boolean
  /** Height follows content (with `minHeight`) even when this row isn't measured itself. */
  autoHeight?: boolean
  /** A new object whenever the row's cells must redraw for more than a scroll or a resize. */
  cellsVersion?: object
  /** Width of the visible area, given to rows with an open Detail Row. */
  viewportWidth?: number
}
/** Above the groups held at the top, under the pinned rows. */
export const stickyRowZIndex = 15
/** Above the body's cell scale (merged 1, pinned 2, pinned merged 3); a group slides under the ones around it. */
export const groupRowZIndex = (level: number) =>
  stickyRowZIndex - 1 - Math.min(level, 10)
export const RowPositionContext = createContext<RowPosition | null>(null)
/** Context, not a prop: React's dev build deep-diffs props and this holds every row. */
export const SpanIndexContext =
  createContext<GridCellSpanIndex<RowData> | null>(null)
export const ColumnIndexContext = createContext<number>(-1)

export interface CellSpan {
  rowSpan: number
  colSpan: number
  width: number
  height: number
  rowHeight: number
  stickyTop: number
}
/** Ids of the columns (leaves and groups) being dragged; null when no column is dragged. */
export const ColumnDragContext = createContext<ReadonlySet<string> | null>(null)

export const CellSpanContext = createContext<CellSpan | null>(null)

function required<T>(value: T | null, part: string): T {
  if (value === null) {
    throw new Error(`${part} must be rendered inside <DataGridRoot>.`)
  }
  return value
}

export function useGridContext(part: string) {
  return required(useContext(GridContext), part)
}

export function useLayoutContext(part: string) {
  return required(useContext(LayoutContext), part)
}

export function useRowPosition(part: string) {
  const position = useContext(RowPositionContext)
  if (!position) {
    throw new Error(`${part} must be rendered inside <DataGridBody>.`)
  }
  return position
}

export function useColumnIndex(part: string) {
  const index = useContext(ColumnIndexContext)
  if (index < 0) {
    throw new Error(`${part} must be rendered by its row.`)
  }
  return index
}
