import {
  useVirtualizer,
  type Virtualizer,
  type VirtualItem,
} from "@tanstack/react-virtual"
import type { RowData } from "@tanstack/react-table"
import { useLayoutEffect } from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"

export interface DataGridVirtualizerOptions {
  getScrollElement: () => HTMLElement | null
  rowHeight?: number
  headerHeight?: number
  rowOverscan?: number
  columnOverscan?: number
}

export interface DataGridVirtualizer<TData extends RowData> {
  /** The scrolling (centre) rows, in the row virtualizer's index order. */
  rows: GridRow<TData>[]
  topRows: GridRow<TData>[]
  bottomRows: GridRow<TData>[]
  rowHeight: number
  columns: GridColumn<TData>[]
  virtualRows: VirtualItem[]
  virtualColumns: VirtualItem[]
  headerRowCount: number
  headerHeight: number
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
    headerHeight = 40,
    rowOverscan = 6,
    columnOverscan = 2,
  }: DataGridVirtualizerOptions
): DataGridVirtualizer<TData> {
  const rows = grid.getCenterRows()
  const topRows = grid.getTopRows()
  const bottomRows = grid.getBottomRows()
  const columns = grid.getAllLeafColumns()
  const headerRowCount = grid.getHeaderGroups().length
  const headerBlockHeight = headerHeight * headerRowCount
  const startPadding = headerBlockHeight + rowHeight * topRows.length
  const endPadding = rowHeight * bottomRows.length

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rows.length,
    getScrollElement,
    estimateSize: () => rowHeight,
    getItemKey: (index) => rows[index]?.id ?? index,
    overscan: rowOverscan,
    paddingStart: startPadding,
    paddingEnd: endPadding,
    scrollPaddingStart: startPadding,
    scrollPaddingEnd: endPadding,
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
  }, [rowVirtualizer, rowHeight, startPadding, endPadding])

  return {
    rows,
    topRows,
    bottomRows,
    rowHeight,
    columns,
    virtualRows: rowVirtualizer.getVirtualItems(),
    virtualColumns: columnVirtualizer.getVirtualItems(),
    headerRowCount,
    headerHeight,
    totalHeight: rowVirtualizer.getTotalSize(),
    totalWidth,
    rowVirtualizer,
    columnVirtualizer,
  }
}
