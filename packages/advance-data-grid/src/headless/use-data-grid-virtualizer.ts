import {
  defaultRangeExtractor,
  useVirtualizer,
  type Range,
  type ScrollToOptions,
  type Virtualizer,
  type VirtualItem,
} from "@tanstack/react-virtual"
import type { RowData } from "@tanstack/react-table"
import { useCallback, useLayoutEffect, useMemo } from "react"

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
  /** While true, `virtualRows` index Loading Skeleton rows, not `rows`. */
  loading: boolean
  virtualRows: VirtualItem[]
  virtualColumns: VirtualItem[]
  headerRowCount: number
  headerHeight: number
  totalHeight: number
  totalWidth: number
  startColumnCount: number
  endColumnCount: number
  startWidth: number
  endWidth: number
  scrollToColumn: (index: number, options?: ScrollToOptions) => void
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
  const rows = grid.getRowModel().rows
  const loading = grid.getIsLoading()
  const rowCount = loading ? grid.getSkeletonRowCount() : rows.length
  const startColumns = grid.getStartVisibleLeafColumns()
  const centerColumns = grid.getCenterVisibleLeafColumns()
  const endColumns = grid.getEndVisibleLeafColumns()
  const columns = useMemo(
    () => [...startColumns, ...centerColumns, ...endColumns],
    [startColumns, centerColumns, endColumns]
  )
  const startColumnCount = startColumns.length
  const endColumnCount = endColumns.length
  const startWidth = grid.getStartTotalSize()
  const endWidth = grid.getEndTotalSize()
  const headerRowCount = grid.getHeaderGroups().length
  const headerBlockHeight = headerHeight * headerRowCount

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rowCount,
    getScrollElement,
    estimateSize: () => rowHeight,
    getItemKey: (index) =>
      loading ? `skeleton-${index}` : (rows[index]?.id ?? index),
    overscan: rowOverscan,
    paddingStart: headerBlockHeight,
    scrollPaddingStart: headerBlockHeight,
  })

  const centerEnd = columns.length - endColumnCount
  const columnRange = useCallback(
    (range: Range) => {
      const indexes: number[] = []
      for (let i = 0; i < startColumnCount; i++) indexes.push(i)
      for (const i of defaultRangeExtractor(range)) {
        if (i >= startColumnCount && i < centerEnd) indexes.push(i)
      }
      for (let i = centerEnd; i < range.count; i++) indexes.push(i)
      return indexes
    },
    [startColumnCount, centerEnd]
  )

  const columnVirtualizer = useVirtualizer<HTMLElement, Element>({
    horizontal: true,
    rangeExtractor: columnRange,
    scrollPaddingStart: startWidth,
    scrollPaddingEnd: endWidth,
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

  const scrollToColumn = useCallback(
    (index: number, options?: ScrollToOptions) => {
      if (index < startColumnCount || index >= centerEnd) return
      columnVirtualizer.scrollToIndex(index, options)
    },
    [columnVirtualizer, startColumnCount, centerEnd]
  )

  return {
    rows,
    columns,
    loading,
    virtualRows: rowVirtualizer.getVirtualItems(),
    virtualColumns: columnVirtualizer.getVirtualItems(),
    headerRowCount,
    headerHeight,
    totalHeight: rowVirtualizer.getTotalSize(),
    totalWidth,
    startColumnCount,
    endColumnCount,
    startWidth,
    endWidth,
    scrollToColumn,
    rowVirtualizer,
    columnVirtualizer,
  }
}
