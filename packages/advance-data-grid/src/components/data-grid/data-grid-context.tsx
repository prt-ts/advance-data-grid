"use client"

import { createContext, use } from "react"

import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { DataGridInstance, GridColumn } from "@/headless/features"

export const GridContext = createContext<DataGridInstance<any, any> | null>(
  null
)
export const LayoutContext = createContext<DataGridVirtualizer<any> | null>(
  null
)

export interface RowPosition {
  ariaRowIndex: number
  start: number
  size: number
  columns: GridColumn<any>[]
  firstColumn: number
  lastColumn: number
  columnOffset: number
}
export const RowPositionContext = createContext<RowPosition | null>(null)
export const ColumnIndexContext = createContext<number>(-1)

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
