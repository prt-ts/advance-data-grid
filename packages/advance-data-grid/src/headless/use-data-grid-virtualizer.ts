import {
  defaultRangeExtractor,
  useVirtualizer,
  type Range,
  type ScrollToOptions,
  type Virtualizer,
  type VirtualItem,
} from "@tanstack/react-virtual"
import type { RowData } from "@tanstack/react-table"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import { getGridRowModel } from "@/headless/grid-row-model"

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
  /** Keeps this row rendered when it scrolls out of view (e.g. while it is dragged). */
  keepRowId?: string | null
}

/** Offsets and sizes of the rows in one pinned area, in its own coordinates. */
export interface PinnedRowsLayout {
  starts: number[]
  sizes: number[]
  height: number
  /** Height of `count` rows starting at row `index`. */
  getRowsHeight: (index: number, count: number) => number
  /** Set when rows measure their own height (`rowHeight: "auto"`). */
  measureElement?: (node: Element | null) => void
}

/** Where the grand-total row sits: inside the top or bottom pinned area, after its pinned rows. */
export interface GrandTotalRowLayout {
  position: "top" | "bottom"
  start: number
  size: number
}

export interface DataGridVirtualizer<TData extends RowData> {
  /** The scrolling (centre) rows, in the row virtualizer's index order; a Server Row Model leaves holes for rows not loaded. */
  rows: GridRow<TData>[]
  topRows: GridRow<TData>[]
  bottomRows: GridRow<TData>[]
  /** Pinned areas; their `height` includes the grand-total row. */
  topLayout: PinnedRowsLayout
  bottomLayout: PinnedRowsLayout
  grandTotal: GrandTotalRowLayout | null
  columns: GridColumn<TData>[]
  /** While true, `virtualRows` index Loading Skeleton rows, not `rows`. */
  loading: boolean
  virtualRows: VirtualItem[]
  /** The centre row that stays in view while the Grid scrolls: the row being edited, or holding the cell being edited. */
  stickyRowId: string | undefined
  virtualColumns: VirtualItem[]
  /** Column header rows plus the Filter Row when it is on. */
  headerRowCount: number
  columnHeaderRowCount: number
  headerHeight: number
  /** Height of the whole header. */
  headerBlockHeight: number
  filterRowHeight: number
  /** What the header and the pinned rows and columns cover at each edge of the visible area. */
  insets: { top: number; bottom: number; start: number; end: number }
  measureRows: boolean
  estimatedRowHeight: number
  totalHeight: number
  totalWidth: number
  /** Width of the visible area, 0 before the first measurement. */
  viewportWidth: number
  /** Height of the row itself, without its Detail Row (the guess when rows are measured). */
  getRowHeight: (index: number) => number
  /** Laid-out height of `count` centre rows starting at `index`, with their Detail Rows. */
  getRowsHeight: (index: number, count: number) => number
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

const noPinnedRows: never[] = []
const zeroWidth = () => 0

const noUpdates = () => () => {}
const isServer = () => true
const isBrowser = () => false
// a large screen, so the server's page fills most of them
const serverRect = { width: 1920, height: 1080 }

export function useDataGridVirtualizer<TData extends RowData>(
  grid: DataGridInstance<TData, unknown>,
  {
    getScrollElement,
    rowHeight = grid.getDensityMetrics().rowHeight,
    estimatedRowHeight = grid.getDensityMetrics().rowHeight,
    estimatedDetailRowHeight = 200,
    headerHeight = grid.getDensityMetrics().headerHeight,
    rowOverscan = 6,
    columnOverscan = 2,
    keepRowId,
  }: DataGridVirtualizerOptions<TData>
): DataGridVirtualizer<TData> {
  useSyncExternalStore(
    grid.subscribeAvailableWidth,
    grid.getAvailableWidth,
    zeroWidth
  )
  const observed = useRef<{
    grid: unknown
    element: HTMLElement | null
    stop?: () => void
  }>(undefined)
  // Callers often pass an inline getter, so compare the element: reading its width forces a layout.
  useLayoutEffect(() => {
    const element = getScrollElement()
    const last = observed.current
    if (last && last.element === element && last.grid === grid) return
    last?.stop?.()
    observed.current = { grid, element }
    if (!element) return
    const update = () => grid.setAvailableWidth(element.clientWidth)
    update()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(update)
    observer.observe(element)
    observed.current.stop = () => observer.disconnect()
  })
  useLayoutEffect(
    () => () => {
      observed.current?.stop?.()
      observed.current = undefined
    },
    []
  )
  // A server can't measure the Grid or know the user's time zone, so its page holds a Loading Skeleton.
  const onServer = useSyncExternalStore(noUpdates, isBrowser, isServer)
  const initialRect = onServer ? serverRect : undefined
  const loading = grid.getIsLoading() || onServer
  const rowModel = getGridRowModel(grid)
  const rows = rowModel.getRows()
  const topRows = loading ? noPinnedRows : grid.getTopRows()
  const bottomRows = loading ? noPinnedRows : grid.getBottomRows()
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
  const columnHeaderRowCount = grid.getHeaderGroups().length
  const headerRowCount = columnHeaderRowCount + (grid.getHasFilterRow() ? 1 : 0)
  // taller column headers, e.g. with charts, don't stretch the Filter Row
  const filterRowHeight = Math.min(
    headerHeight,
    grid.getDensityMetrics().headerHeight
  )
  const headerBlockHeight =
    headerHeight * columnHeaderRowCount +
    (grid.getHasFilterRow() ? filterRowHeight : 0)
  const measureRows = rowHeight === "auto"
  const fixedRowHeight =
    typeof rowHeight === "number" ? rowHeight : estimatedRowHeight
  const heightOf = (row: GridRow<TData>) =>
    typeof rowHeight === "function" ? rowHeight(row) : fixedRowHeight
  const grandTotalPosition =
    loading || grid.getEmptyReason() ? null : grid.getGrandTotalRowPosition()
  const pinnedTop = usePinnedRowsLayout(topRows, heightOf, measureRows)
  const pinnedBottom = usePinnedRowsLayout(bottomRows, heightOf, measureRows)
  const grandTotalArea = grandTotalPosition === "top" ? pinnedTop : pinnedBottom
  const grandTotal = grandTotalPosition
    ? {
        position: grandTotalPosition,
        start: grandTotalArea.height,
        size: fixedRowHeight,
      }
    : null
  const withGrandTotal = (layout: PinnedRowsLayout, position: string) =>
    grandTotal?.position === position
      ? { ...layout, height: layout.height + grandTotal.size }
      : layout
  const topLayout = withGrandTotal(pinnedTop, "top")
  const bottomLayout = withGrandTotal(pinnedBottom, "bottom")
  const startPadding = headerBlockHeight + topLayout.height
  const endPadding = bottomLayout.height
  const getRowHeight = (index: number) => {
    const row = rows[index]
    return row && !loading ? heightOf(row) : fixedRowHeight
  }

  const hasDetailRows = grid.getHasDetailRows() && !loading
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

  const keepRowIndex = keepRowId
    ? rows.findIndex((row) => row?.id === keepRowId)
    : -1
  const rowRange = useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range)
      if (keepRowIndex < 0 || indexes.includes(keepRowIndex)) return indexes
      return [...indexes, keepRowIndex].sort((a, b) => a - b)
    },
    [keepRowIndex]
  )

  // stable while scrolling: a new function makes the virtualizer lay out every row again
  const getRowKey = useCallback(
    (index: number) => {
      if (loading) return `skeleton-${index}`
      const id = rows[index]?.id
      if (id === undefined) return index
      // an open Detail Row gets its own key, so its measured height never sticks to the closed row
      const open =
        detailRowsBefore !== undefined &&
        detailRowsBefore[index + 1]! > detailRowsBefore[index]!
      return open ? `${id}\u0000detail` : id
    },
    [loading, rows, detailRowsBefore]
  )
  const getColumnKey = useCallback(
    (index: number) => columns[index]?.id ?? index,
    [columns]
  )

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: rowCount,
    getScrollElement,
    ...(initialRect && { initialRect }),
    estimateSize: (index) =>
      getRowHeight(index) +
      (isDetailRowOpen(index) ? estimatedDetailRowHeight : 0),
    getItemKey: getRowKey,
    overscan: rowOverscan,
    rangeExtractor: rowRange,
    paddingStart: startPadding,
    paddingEnd: endPadding,
    scrollPaddingStart: startPadding,
    scrollPaddingEnd: endPadding,
  })

  const centerEnd = columns.length - endColumnCount
  const editingColumnId = grid.atoms.editingCell.get()?.columnId
  const keepColumnIndex =
    editingColumnId === undefined
      ? -1
      : columns.findIndex((column) => column.id === editingColumnId)
  const columnRange = useCallback(
    (range: Range) => {
      const indexes: number[] = []
      for (let i = 0; i < startColumnCount; i++) indexes.push(i)
      const center = defaultRangeExtractor(range).filter(
        (i) => i >= startColumnCount && i < centerEnd
      )
      let first = center[0] ?? 0
      let last = center.at(-1) ?? -1
      // centre columns render as one run, so it grows to reach the open Cell Editor
      if (
        center.length > 0 &&
        keepColumnIndex >= startColumnCount &&
        keepColumnIndex < centerEnd
      ) {
        first = Math.min(first, keepColumnIndex)
        last = Math.max(last, keepColumnIndex)
      }
      for (let i = first; i <= last; i++) indexes.push(i)
      for (let i = centerEnd; i < range.count; i++) indexes.push(i)
      return indexes
    },
    [startColumnCount, centerEnd, keepColumnIndex]
  )

  const columnVirtualizer = useVirtualizer<HTMLElement, Element>({
    horizontal: true,
    isRtl: grid.getDirection() === "rtl",
    rangeExtractor: columnRange,
    scrollPaddingStart: startWidth,
    scrollPaddingEnd: endWidth,
    count: columns.length,
    getScrollElement,
    ...(initialRect && { initialRect }),
    estimateSize: (index) => columns[index]?.getSize() ?? 0,
    getItemKey: getColumnKey,
    overscan: columnOverscan,
  })

  const totalWidth = grid.getTotalSize()
  // changes with any column's width, also when the total stays
  const columnOffsets = grid.getColumnOffsets()
  useLayoutEffect(() => {
    columnVirtualizer.measure()
  }, [columnVirtualizer, columns, columnOffsets])
  useLayoutEffect(() => {
    rowVirtualizer.measure()
    if (!measureRows) return
    // that also forgot the rows on screen, which only report again when they resize
    for (const node of rowVirtualizer.elementsCache.values()) {
      if (node.isConnected) rowVirtualizer.measureElement(node)
    }
  }, [rowVirtualizer, rowHeight, fixedRowHeight, measureRows])

  const virtualRows = rowVirtualizer.getVirtualItems()
  // the kept row can be far from the view; the rows between them aren't needed
  const viewRows = virtualRows.filter(({ index }) => index !== keepRowIndex)
  const firstRow = viewRows[0]?.index
  const lastRow = viewRows.at(-1)?.index
  const editingRowId =
    grid.getEditingRowId() ?? grid.atoms.editingCell.get()?.rowId
  const stickyRowId =
    editingRowId !== undefined &&
    !loading &&
    virtualRows.some(({ index }) => rows[index]?.id === editingRowId) &&
    // a row can't leave its place while cells merge across rows
    Object.keys(grid.getCellSpanIndex().rowSpans).length === 0
      ? editingRowId
      : undefined
  useEffect(() => {
    if (!loading && firstRow !== undefined && lastRow !== undefined) {
      rowModel.loadRows(firstRow, lastRow + 1)
    }
  })

  const getRowsHeight = useCallback(
    (index: number, count: number) => {
      const measured = rowVirtualizer.measurementsCache
      const top = measured[index]
      const bottom = measured[index + count - 1]
      return top && bottom ? bottom.end - top.start : 0
    },
    [rowVirtualizer]
  )

  const scrollToColumn = useCallback(
    (index: number, options?: ScrollToOptions) => {
      if (index < startColumnCount || index >= centerEnd) return
      columnVirtualizer.scrollToIndex(index, options)
    },
    [columnVirtualizer, startColumnCount, centerEnd]
  )

  return {
    rows,
    topRows,
    bottomRows,
    topLayout,
    bottomLayout,
    grandTotal,
    columns,
    loading,
    virtualRows,
    stickyRowId,
    virtualColumns: columnVirtualizer.getVirtualItems(),
    headerRowCount,
    columnHeaderRowCount,
    headerHeight,
    filterRowHeight,
    headerBlockHeight,
    insets: {
      top: startPadding,
      bottom: endPadding,
      start: startWidth,
      end: endWidth,
    },
    measureRows,
    estimatedRowHeight: fixedRowHeight,
    totalHeight: rowVirtualizer.getTotalSize(),
    totalWidth,
    viewportWidth: rowVirtualizer.scrollRect?.width ?? 0,
    getRowHeight,
    getRowsHeight,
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

function usePinnedRowsLayout<TData extends RowData>(
  rows: GridRow<TData>[],
  heightOf: (row: GridRow<TData>) => number,
  measure: boolean
): PinnedRowsLayout {
  const [measured, setMeasured] = useState<Record<string, number>>({})
  const [rowIds] = useState(() => new WeakMap<Element, string>())
  const observer = useMemo(() => {
    if (!measure || typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver((entries) => {
      const sizes: Record<string, number> = {}
      for (const { target } of entries) {
        if (!target.isConnected) {
          observer.unobserve(target)
          continue
        }
        const id = rowIds.get(target)
        if (id !== undefined) sizes[id] = (target as HTMLElement).offsetHeight
      }
      setMeasured((old) =>
        Object.entries(sizes).every(([id, size]) => old[id] === size)
          ? old
          : { ...old, ...sizes }
      )
    })
    return observer
  }, [measure, rowIds])
  useEffect(() => () => observer?.disconnect(), [observer])
  const measureElement = useCallback(
    (node: Element | null) => {
      if (!node || !observer) return
      const id = rows[Number((node as HTMLElement).dataset.index)]?.id
      if (id !== undefined) rowIds.set(node, id)
      observer.observe(node)
    },
    [observer, rows, rowIds]
  )

  const starts: number[] = []
  const sizes: number[] = []
  let height = 0
  for (const row of rows) {
    const size = (measure ? measured[row.id] : undefined) ?? heightOf(row)
    starts.push(height)
    sizes.push(size)
    height += size
  }
  // stable while no size changes, so scrolling doesn't redraw the pinned rows
  const sizeKey = sizes.join()
  const getRowsHeight = useMemo(() => {
    const heights = sizeKey ? sizeKey.split(",").map(Number) : []
    return (index: number, count: number) =>
      heights
        .slice(index, index + count)
        .reduce((total, size) => total + size, 0)
  }, [sizeKey])
  return {
    starts,
    sizes,
    height,
    getRowsHeight,
    measureElement: observer ? measureElement : undefined,
  }
}
