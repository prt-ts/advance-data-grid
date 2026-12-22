"use client"

import type { RowData } from "@tanstack/react-table"
import { createContext, use } from "react"

import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { DataGridInstance, GridColumn } from "@/headless/features"
import type { GridCellSpanIndex } from "@/headless/merged-cells"
import type { ColumnWindow } from "@/components/data-grid/column-window"

export type AnyDataGrid = DataGridInstance<RowData, unknown>

export const GridContext = createContext<AnyDataGrid | null>(null)
export const LayoutContext = createContext<DataGridVirtualizer<RowData> | null>(
  null
)

export interface RowPosition extends ColumnWindow {
  ariaRowIndex: number
  start: number
  size: number
  columns: GridColumn<RowData>[]
  rowIndex: number
  isFirstRendered: boolean
  spanIndex: GridCellSpanIndex<RowData>
  /** Height of `count` rows starting at `rowIndex`. */
  measureRows: (rowIndex: number, count: number) => number
  stickyTop: number
}
export const RowPositionContext = createContext<RowPosition | null>(null)
export const ColumnIndexContext = createContext<number>(-1)

export interface CellSpan {
  rowSpan: number
  colSpan: number
  width: number
  height: number
  rowHeight: number
  stickyTop: number
}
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
