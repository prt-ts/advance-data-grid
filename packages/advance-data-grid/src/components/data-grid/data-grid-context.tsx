"use client"

import type { RowData } from "@tanstack/react-table"
import { createContext, use } from "react"

import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { DataGridInstance, GridColumn } from "@/headless/features"
import type { GridCellSpanIndex } from "@/headless/merged-cells"
import type { ColumnWindow } from "@/components/data-grid/column-window"

export const cellPaddingInline = "var(--data-grid-cell-padding-inline, 12px)"

export type AnyDataGrid = DataGridInstance<RowData, unknown>

export const GridContext = createContext<AnyDataGrid | null>(null)
export type DataGridStripes = "columns" | "rows"
export const StripesContext = createContext<DataGridStripes | undefined>(
  undefined
)
/** Tints over the background color, so hover, selection and find matches still show. */
export const stripeClass =
  "data-striped:[background-image:linear-gradient(var(--data-grid-stripe),var(--data-grid-stripe))]"

/** Whether to stripe the column at `columnIndex`. */
export function useColumnStripe(columnIndex: number) {
  const striped = use(StripesContext) === "columns" && columnIndex % 2 === 1
  return striped || undefined
}

/** Whether to stripe the row at `rowIndex`. */
export function useRowStripe(rowIndex: number) {
  const striped = use(StripesContext) === "rows" && rowIndex % 2 === 1
  return striped || undefined
}

/** True for the `aside` of a `<DataGridRoot>`, which sits in a resizable panel group. */
export const ResizableAsideContext = createContext(false)
export const LayoutContext = createContext<DataGridVirtualizer<RowData> | null>(
  null
)

export interface RowPosition extends ColumnWindow {
  index: number
  ariaRowIndex: number
  start: number
  size: number
  /** Set when rows are measured from content; `size` is then the last measurement. */
  measureElement: ((node: Element | null) => void) | undefined
  minHeight: number
  columns: GridColumn<RowData>[]
  isFirstRendered: boolean
  spanIndex: GridCellSpanIndex<RowData>
  /** This row's position in `spanIndex.rows`. */
  spanRowIndex: number
  /** Height of `count` rows starting at row `index`. */
  getRowsHeight: (index: number, count: number) => number
  stickyTop: number
  /** Set for the editing row that stays in view: its distance from the bottom of the visible area. */
  stickyBottom?: number
  /** The row sits in flow inside its Detail Row group, which is positioned and measured instead. */
  inDetailGroup?: boolean
  /** Height follows content (with `minHeight`) even when this row isn't measured itself. */
  autoHeight?: boolean
  /** A new object whenever the row's cells must redraw for more than a scroll or a resize. */
  cellsVersion?: object
  /** Width of the visible area, given to rows with an open Detail Row. */
  viewportWidth?: number
}
/** Above the body's cell scale (merged 1, pinned 2, pinned merged 3), under the pinned rows. */
export const stickyRowZIndex = 4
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
  return required(use(GridContext), part)
}

export function useLayoutContext(part: string) {
  return required(use(LayoutContext), part)
}

export function useRowPosition(part: string) {
  const position = use(RowPositionContext)
  if (!position) {
    throw new Error(`${part} must be rendered inside <DataGridBody>.`)
  }
  return position
}

export function useColumnIndex(part: string) {
  const index = use(ColumnIndexContext)
  if (index < 0) {
    throw new Error(`${part} must be rendered by its row.`)
  }
  return index
}
