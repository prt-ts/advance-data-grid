import {
  useVirtualizer,
  type Virtualizer,
  type VirtualItem,
} from "@tanstack/react-virtual"
import type { RowData } from "@tanstack/react-table"
import { useLayoutEffect } from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"

/** A fixed height, a height per row, or `"auto"` to measure each row's content. */
export type DataGridRowHeight<TData extends RowData = RowData> =
  number | ((row: GridRow<TData>) => number) | "auto"

export interface DataGridVirtualizerOptions<TData extends RowData = RowData> {
  getScrollElement: () => HTMLElement | null
  rowHeight?: DataGridRowHeight<TData>
  /** First guess and minimum height of measured (`"auto"`) rows. */
  estimatedRowHeight?: number
  headerHeight?: number
  rowOverscan?: number
  columnOverscan?: number
}

export interface DataGridVirtualizer<TData extends RowData> {
  rows: GridRow<TData>[]
  columns: GridColumn<TData>[]
  virtualRows: VirtualItem[]
  virtualColumns: VirtualItem[]
  headerRowCount: number
  headerHeight: number
  measureRows: boolean
  estimatedRowHeight: number
  totalHeight: number
  totalWidth: number
  rowVirtualizer: Virtualizer<HTMLElement, Element>
  columnVirtualizer: Virtualizer<HTMLElement, Element>
}

export function useDataGridVirtualizer<TData extends RowData>(
  grid: DataGridInstance<TData, unknown>,
  {
    getScrollElement,
    rowHeight = 36,
    estimatedRowHeight = 36,
    headerHeight = 40,
    rowOverscan = 6,
    columnOverscan = 2,
  }: DataGridVirtualizerOptions<TData>
): DataGridVirtualizer<TData> {
  const rows = grid.getRowModel().rows
  const columns = grid.getAllLeafColumns()
  const headerRowCount = grid.getHeaderGroups().length
  const headerBlockHeight = headerHeight * headerRowCount
  const measureRows = rowHeight === "auto"
  const fixedRowHeight =
    typeof rowHeight === "number" ? rowHeight : estimatedRowHeight

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rows.length,
    getScrollElement,
    estimateSize:
      typeof rowHeight === "function"
        ? (index) => {
            const row = rows[index]
            return row ? rowHeight(row) : estimatedRowHeight
          }
        : () => fixedRowHeight,
    getItemKey: (index) => rows[index]?.id ?? index,
    overscan: rowOverscan,
    paddingStart: headerBlockHeight,
    scrollPaddingStart: headerBlockHeight,
  })

  const columnVirtualizer = useVirtualizer<HTMLElement, Element>({
    horizontal: true,
    count: columns.length,
    getScrollElement,
    estimateSize: (index) => columns[index]?.getSize() ?? 0,
    getItemKey: (index) => columns[index]?.id ?? index,
    overscan: columnOverscan,
  })

  const totalWidth = grid.getTotalSize()
  useLayoutEffect(() => {
    columnVirtualizer.measure()
  }, [columnVirtualizer, columns, totalWidth])
  useLayoutEffect(() => {
    rowVirtualizer.measure()
  }, [rowVirtualizer, rowHeight, fixedRowHeight, headerBlockHeight])

  return {
    rows,
    columns,
    virtualRows: rowVirtualizer.getVirtualItems(),
    virtualColumns: columnVirtualizer.getVirtualItems(),
    headerRowCount,
    headerHeight,
    measureRows,
    estimatedRowHeight: fixedRowHeight,
    totalHeight: rowVirtualizer.getTotalSize(),
    totalWidth,
    rowVirtualizer,
    columnVirtualizer,
  }
}
