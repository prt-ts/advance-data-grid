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
  /** First guess of a Detail Row's height before it is measured. */
  estimatedDetailRowHeight?: number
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
  /** Width of the visible area, 0 before the first measurement. */
  viewportWidth: number
  /** Height of the row itself, without its Detail Row (the guess when rows are measured). */
  getRowHeight: (index: number) => number
  /** Open Detail Rows in total, and above the row at `index`. */
  detailRowCount: number
  getDetailRowsBefore: (index: number) => number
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
    estimatedRowHeight = 36,
    estimatedDetailRowHeight = 200,
    headerHeight = 40,
    rowOverscan = 6,
    columnOverscan = 2,
  }: DataGridVirtualizerOptions<TData>
): DataGridVirtualizer<TData> {
  const rows = grid.getRowModel().rows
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
  const getRowHeight = (index: number) => {
    const row = rows[index]
    return typeof rowHeight === "function" && row
      ? rowHeight(row)
      : fixedRowHeight
  }

  const hasDetailRows = grid.getHasDetailRows()
  const expanded = grid.atoms.expanded.get()
  const detailRowsBefore = useMemo(() => {
    if (!hasDetailRows || !expanded) return undefined
    const before = new Uint32Array(rows.length + 1)
    rows.forEach((row, i) => {
      before[i + 1] = before[i]! + (row.getIsDetailRowOpen() ? 1 : 0)
    })
    return before
  }, [hasDetailRows, expanded, rows])
  const getDetailRowsBefore = (index: number) => detailRowsBefore?.[index] ?? 0
  const isDetailRowOpen = (index: number) =>
    getDetailRowsBefore(index + 1) > getDetailRowsBefore(index)

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rows.length,
    getScrollElement,
    estimateSize: (index) =>
      getRowHeight(index) +
      (isDetailRowOpen(index) ? estimatedDetailRowHeight : 0),
    // an open Detail Row gets its own key, so its measured height never sticks to the closed row
    getItemKey: (index) => {
      const id = rows[index]?.id
      if (id === undefined) return index
      return isDetailRowOpen(index) ? `${id}\u0000detail` : id
    },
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
    virtualRows: rowVirtualizer.getVirtualItems(),
    virtualColumns: columnVirtualizer.getVirtualItems(),
    headerRowCount,
    headerHeight,
    measureRows,
    estimatedRowHeight: fixedRowHeight,
    totalHeight: rowVirtualizer.getTotalSize(),
    totalWidth,
    viewportWidth: rowVirtualizer.scrollRect?.width ?? 0,
    getRowHeight,
    detailRowCount: detailRowsBefore?.[rows.length] ?? 0,
    getDetailRowsBefore,
    startColumnCount,
    endColumnCount,
    startWidth,
    endWidth,
    scrollToColumn,
    rowVirtualizer,
    columnVirtualizer,
  }
}
