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
  rows: GridRow<TData>[]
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
    rowHeight = grid.getDensityMetrics().rowHeight,
    headerHeight = grid.getDensityMetrics().headerHeight,
    rowOverscan = 6,
    columnOverscan = 2,
  }: DataGridVirtualizerOptions
): DataGridVirtualizer<TData> {
  const rows = grid.getRowModel().rows
  const columns = grid.getAllLeafColumns()
  const headerRowCount = grid.getHeaderGroups().length
  const headerBlockHeight = headerHeight * headerRowCount

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rows.length,
    getScrollElement,
    estimateSize: () => rowHeight,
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
  }, [rowVirtualizer, rowHeight, headerBlockHeight])

  return {
    rows,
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
