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
  /** Keeps this row rendered when it scrolls out of view (e.g. while it is dragged). */
  keepRowId?: string | null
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
  measureRows: boolean
  estimatedRowHeight: number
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
    rowHeight = grid.getDensityMetrics().rowHeight,
    estimatedRowHeight = grid.getDensityMetrics().rowHeight,
    headerHeight = grid.getDensityMetrics().headerHeight,
    rowOverscan = 6,
    columnOverscan = 2,
    keepRowId,
  }: DataGridVirtualizerOptions<TData>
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
  const measureRows = rowHeight === "auto"
  const fixedRowHeight =
    typeof rowHeight === "number" ? rowHeight : estimatedRowHeight

  const keepRowIndex = keepRowId
    ? rows.findIndex((row) => row.id === keepRowId)
    : -1
  const rowRange = useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range)
      if (keepRowIndex < 0 || indexes.includes(keepRowIndex)) return indexes
      return [...indexes, keepRowIndex].sort((a, b) => a - b)
    },
    [keepRowIndex]
  )

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rowCount,
    getScrollElement,
    estimateSize:
      typeof rowHeight === "function" && !loading
        ? (index) => {
            const row = rows[index]
            return row ? rowHeight(row) : estimatedRowHeight
          }
        : () => fixedRowHeight,
    getItemKey: (index) =>
      loading ? `skeleton-${index}` : (rows[index]?.id ?? index),
    overscan: rowOverscan,
    rangeExtractor: rowRange,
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
  }, [rowVirtualizer, rowHeight, fixedRowHeight, headerBlockHeight])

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
    measureRows,
    estimatedRowHeight: fixedRowHeight,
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
