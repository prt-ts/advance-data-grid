"use client"

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import {
  memo,
  use,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import type { PinnedRowsLayout } from "@/headless/use-data-grid-virtualizer"
import {
  RowPositionContext,
  SpanIndexContext,
  stickyRowZIndex,
  useGridContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { DataGridDetailRow } from "@/components/data-grid/data-grid-detail-row"
import { DataGridGrandTotalRow } from "@/components/data-grid/data-grid-grand-total-row"
import { DataGridSkeletonRow } from "@/components/data-grid/data-grid-skeleton"
import { DataGridRowsError } from "@/components/data-grid/data-grid-rows-error"
import {
  renderEmptyState,
  type DataGridEmptyStateContext,
} from "@/components/data-grid/data-grid-empty-state"
import {
  getColumnWindow,
  type ColumnWindow,
} from "@/components/data-grid/column-window"
import { rowDragId, RowDragContext } from "@/components/data-grid/data-grid-dnd"
import { DataGridCellMenu } from "@/components/data-grid/data-grid-cell-menu"
import {
  getRowDragShift,
  useRowGlide,
} from "@/components/data-grid/data-grid-motion"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
  /** Replaces the message shown when there are no rows or no rows match the filters. */
  emptyState?: (context: DataGridEmptyStateContext<TData>) => ReactNode
  /** Renders an open Detail Row; defaults to `<DataGridDetailRow row={row} />`. */
  detailRow?: (row: GridRow<TData>) => ReactNode
  /** Replaces the grand-total row (shown with the `grandTotalRow` option); defaults to `<DataGridGrandTotalRow />`. */
  grandTotalRow?: ReactNode
  /** The cell right-click menu; default `<DataGridCellMenu />`, `null` for the browser's menu. */
  cellMenu?: ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderDetailRow = (row: GridRow<RowData>) => (
  <DataGridDetailRow row={row} />
)

export function DataGridBody<TData extends RowData = RowData>({
  children,
  emptyState,
  detailRow,
  grandTotalRow: grandTotalSlot = <DataGridGrandTotalRow />,
  cellMenu = <DataGridCellMenu />,
  style,
  ...props
}: DataGridBodyProps<TData>) {
  const grid = useGridContext("DataGridBody") as unknown as DataGridInstance<
    TData,
    unknown
  >
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const window = getColumnWindow(layout)
  const columnWindow = {
    columns: layout.columns,
    ...window,
    columnSizes: renderedColumnSizes(window, layout.columns),
  }
  const measureElement = layout.measureRows
    ? layout.rowVirtualizer.measureElement
    : undefined
  const renderDetail = grid.getHasDetailRows()
    ? ((detailRow ?? renderDetailRow) as RowSlotProps["render"])
    : undefined
  // Group Rows redraw when grouping or the chosen Aggregations change
  const grouping = `${grid.atoms.grouping.get().join("\n")}\0${JSON.stringify(grid.atoms.columnAggregation.get())}`
  const server = grid.getIsServerRowModel()
  const headerBlockHeight = layout.headerHeight * layout.headerRowCount
  const topHeight = layout.topLayout.height
  const bottomHeight = layout.bottomLayout.height
  const bodyHeight = layout.totalHeight - headerBlockHeight
  const { grandTotal } = layout
  const centerStart =
    layout.headerRowCount +
    layout.topRows.length +
    (grandTotal?.position === "top" ? 1 : 0)
  const bottomStart = centerStart + layout.rows.length + layout.detailRowCount
  const firstRow = layout.virtualRows[0]?.index
  const spanIndex =
    grid.getCellSpanIndex() as unknown as RowPosition["spanIndex"]
  // positions in the span index run top rows, then centre rows, then bottom rows
  const centerSpanStart = layout.topRows.length
  const bottomSpanStart = centerSpanStart + layout.rows.length
  const { rowVirtualizer } = layout
  const getRowsHeight = useCallback(
    (index: number, count: number) => {
      const measured = rowVirtualizer.measurementsCache
      const top = measured[index]
      const bottom = measured[index + count - 1]
      return top && bottom ? bottom.end - top.start : 0
    },
    [rowVirtualizer]
  )
  const getTopRowsHeight = usePinnedRowsHeight(layout.topLayout)
  const getBottomRowsHeight = usePinnedRowsHeight(layout.bottomLayout)
  const spanLayout =
    layout.measureRows && Object.keys(spanIndex.rowSpans).length > 0
      ? layout.totalHeight
      : 0

  const pinnedRows = (
    rows: GridRow<RowData>[],
    pinned: PinnedRowsLayout,
    firstAriaIndex: number,
    firstSpanIndex: number,
    getPinnedRowsHeight: RowPosition["getRowsHeight"]
  ) =>
    rows.map((row, i) => (
      <RowSlot
        key={row.id}
        row={row}
        expanded={row.getIsExpanded()}
        selected={row.getIsSelected()}
        grouping={grouping}
        render={render}
        index={i}
        ariaRowIndex={firstAriaIndex + i + 1}
        start={pinned.starts[i] ?? 0}
        size={pinned.sizes[i] ?? 0}
        measureElement={pinned.measureElement}
        minHeight={layout.estimatedRowHeight}
        isFirstRendered={false}
        spanRowIndex={firstSpanIndex + i}
        getRowsHeight={getPinnedRowsHeight}
        stickyTop={headerBlockHeight}
        spanLayout={spanLayout}
        {...columnWindow}
      />
    ))
  const grandTotalRow = (position: "top" | "bottom", ariaRowIndex: number) =>
    grandTotal?.position === position ? (
      <RowPositionContext
        value={{
          index: 0,
          ariaRowIndex,
          start: grandTotal.start,
          size: grandTotal.size,
          measureElement: undefined,
          minHeight: grandTotal.size,
          isFirstRendered: false,
          spanIndex,
          spanRowIndex: -1,
          getRowsHeight: () => grandTotal.size,
          stickyTop: headerBlockHeight,
          ...columnWindow,
        }}
      >
        {grandTotalSlot}
      </RowPositionContext>
    ) : null
  // The sticky row is in flow after a spacer, as only then it can stick.
  const stickyItem = layout.stickyRowId
    ? layout.virtualRows.find(
        ({ index }) => layout.rows[index]?.id === layout.stickyRowId
      )
    : undefined
  const stickyOffset = stickyItem
    ? stickyItem.start - headerBlockHeight - topHeight
    : 0
  const canDragRows = use(RowDragContext).enabled
  const rowIds = useMemo(
    () => (canDragRows ? layout.rows.map((row) => rowDragId(row.id)) : []),
    [canDragRows, layout.rows]
  )

  return (
    <SpanIndexContext value={spanIndex}>
      <div
        role="rowgroup"
        data-slot="data-grid-body"
        style={{ height: bodyHeight, isolation: "isolate", ...style }}
        {...props}
      >
        {layout.loading ? null : renderEmptyState(grid, emptyState)}
        {cellMenu}
        {layout.topRows.length > 0 || grandTotal?.position === "top" ? (
          <div
            data-slot="data-grid-pinned-rows"
            data-position="top"
            className="bg-background shadow-sm"
            style={{
              position: "sticky",
              top: headerBlockHeight,
              zIndex: stickyRowZIndex + 1,
              height: topHeight,
            }}
          >
            {pinnedRows(
              layout.topRows,
              layout.topLayout,
              layout.headerRowCount,
              0,
              getTopRowsHeight
            )}
            {grandTotalRow("top", centerStart)}
          </div>
        ) : null}
        {stickyItem ? (
          <div aria-hidden style={{ height: stickyOffset }} />
        ) : null}
        <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
          {layout.virtualRows.map((virtualRow) => {
            let row = layout.loading ? null : layout.rows[virtualRow.index]
            if (row === undefined) {
              if (!server) return null
              if (grid.getServerRowState(virtualRow.index) === "failed") {
                return null
              }
              row = null
            }
            const detailOpen = Boolean(
              renderDetail && row?.getIsDetailRowOpen()
            )
            return (
              <RowSlot
                key={row?.id ?? virtualRow.key}
                row={row}
                // re-renders the row when it expands or collapses
                expanded={row?.getIsExpanded() ?? false}
                // rows keep their identity when grouping changes their cells
                grouping={grouping}
                render={render}
                renderDetail={row ? renderDetail : undefined}
                detailOpen={detailOpen}
                groupMeasureElement={layout.rowVirtualizer.measureElement}
                rowHeight={layout.getRowHeight(virtualRow.index)}
                autoHeight={layout.measureRows}
                viewportWidth={detailOpen ? layout.viewportWidth : 0}
                index={virtualRow.index}
                ariaRowIndex={
                  centerStart +
                  virtualRow.index +
                  layout.getDetailRowsBefore(virtualRow.index) +
                  1
                }
                start={virtualRow.start}
                size={virtualRow.size}
                measureElement={measureElement}
                minHeight={layout.estimatedRowHeight}
                selected={row?.getIsSelected() ?? false}
                isFirstRendered={virtualRow.index === firstRow}
                spanRowIndex={centerSpanStart + virtualRow.index}
                getRowsHeight={getRowsHeight}
                stickyTop={headerBlockHeight + topHeight}
                stickyBottom={
                  virtualRow === stickyItem ? bottomHeight : undefined
                }
                spanLayout={spanLayout}
                {...columnWindow}
              />
            )
          })}
        </SortableContext>
        {server
          ? failedBlocks(grid, layout.virtualRows).map(([startRow, endRow]) => (
              <DataGridRowsError
                key={`failed-${startRow}`}
                startRow={startRow}
                endRow={Math.min(endRow, layout.rows.length)}
                ariaRowIndex={centerStart + startRow + 1}
                stickyTop={headerBlockHeight + topHeight}
              />
            ))
          : null}
        {layout.bottomRows.length > 0 || grandTotal?.position === "bottom" ? (
          <>
            <div
              style={{
                height:
                  bodyHeight -
                  topHeight -
                  bottomHeight -
                  stickyOffset -
                  (stickyItem?.size ?? 0),
              }}
            />
            <div
              data-slot="data-grid-pinned-rows"
              data-position="bottom"
              className="bg-background shadow-sm"
              style={{
                position: "sticky",
                bottom: 0,
                zIndex: stickyRowZIndex + 1,
                height: bottomHeight,
              }}
            >
              {pinnedRows(
                layout.bottomRows,
                layout.bottomLayout,
                bottomStart,
                bottomSpanStart,
                getBottomRowsHeight
              )}
              {grandTotalRow(
                "bottom",
                bottomStart + layout.bottomRows.length + 1
              )}
            </div>
          </>
        ) : null}
      </div>
    </SpanIndexContext>
  )
}

// Failed Server Row Model blocks touching the rendered rows, as [startRow, endRow).
function failedBlocks(
  grid: Pick<
    DataGridInstance<RowData, unknown>,
    "getServerBlockRange" | "getServerRowState"
  >,
  virtualRows: { index: number }[]
) {
  const blocks: [number, number][] = []
  for (const { index } of virtualRows) {
    if (grid.getServerRowState(index) !== "failed") continue
    const range = grid.getServerBlockRange(index)
    if (blocks.at(-1)?.[0] !== range[0]) blocks.push(range)
  }
  return blocks
}

function usePinnedRowsHeight(
  pinned: PinnedRowsLayout
): RowPosition["getRowsHeight"] {
  const sizes = pinned.sizes.join()
  return useMemo(() => {
    const heights = sizes ? sizes.split(",").map(Number) : []
    return (index, count) => {
      let total = 0
      for (let i = index; i < index + count; i++) total += heights[i] ?? 0
      return total
    }
  }, [sizes])
}

function renderedColumnSizes(
  window: ColumnWindow,
  columns: GridColumn<RowData>[]
) {
  const sizes: number[] = []
  const at = (index: number) => sizes.push(columns[index]?.getSize() ?? 0)
  for (let i = 0; i < window.startCount; i++) at(i)
  for (let i = window.firstCenter; i <= window.lastCenter; i++) at(i)
  for (let i = columns.length - window.endCount; i < columns.length; i++) at(i)
  return sizes.join()
}

interface RowSlotProps extends Omit<RowPosition, "spanIndex"> {
  /** null draws a Loading Skeleton row. */
  row: GridRow<RowData> | null
  expanded: boolean
  grouping: string
  render: (row: GridRow<RowData>) => ReactNode
  // re-renders the row when a visible column is resized
  columnSizes: string
  // Busts the memo only; row objects keep identity across selection changes.
  selected: boolean
  // re-renders rows drawing merged cells when measured row heights change
  spanLayout: number
  /** Set in grids with Detail Rows: the row and its open Detail Row are positioned and measured as a group. */
  renderDetail?: (row: GridRow<RowData>) => ReactNode
  detailOpen?: boolean
  groupMeasureElement?: (node: Element | null) => void
  rowHeight?: number
  autoHeight?: boolean
}

const RowSlot = memo(function RowSlot({
  row,
  expanded,
  grouping,
  render,
  renderDetail,
  detailOpen,
  groupMeasureElement,
  rowHeight,
  autoHeight,
  viewportWidth,
  index,
  ariaRowIndex,
  start,
  size,
  measureElement,
  minHeight,
  columns,
  startCount,
  endCount,
  firstCenter,
  lastCenter,
  leadingGap,
  trailingGap,
  selected,
  isFirstRendered,
  spanRowIndex,
  getRowsHeight,
  stickyTop,
  stickyBottom,
}: RowSlotProps) {
  const spanIndex = use(SpanIndexContext)!
  const cellsVersion = useMemo(
    () => ({}),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- everything the cells show besides their size and place
    [
      row,
      expanded,
      selected,
      grouping,
      render,
      detailOpen,
      columns,
      spanIndex,
      spanRowIndex,
      stickyTop,
      stickyBottom,
    ]
  )
  const position = useMemo(
    () => ({
      index,
      ariaRowIndex,
      start,
      size,
      measureElement,
      minHeight,
      columns,
      startCount,
      endCount,
      firstCenter,
      lastCenter,
      leadingGap,
      trailingGap,
      isFirstRendered,
      spanIndex,
      spanRowIndex,
      getRowsHeight,
      stickyTop,
      stickyBottom,
      cellsVersion,
    }),
    [
      index,
      ariaRowIndex,
      start,
      size,
      measureElement,
      minHeight,
      columns,
      startCount,
      endCount,
      firstCenter,
      lastCenter,
      leadingGap,
      trailingGap,
      isFirstRendered,
      spanIndex,
      spanRowIndex,
      getRowsHeight,
      stickyTop,
      stickyBottom,
      cellsVersion,
    ]
  )
  const groupPosition = useMemo(
    () => ({
      ...position,
      start: 0,
      size: rowHeight ?? size,
      measureElement: undefined,
      inDetailGroup: true,
      autoHeight,
      viewportWidth,
    }),
    [position, rowHeight, size, autoHeight, viewportWidth]
  )
  if (!row || !renderDetail) {
    return (
      <RowPositionContext value={position}>
        {row ? render(row) : <DataGridSkeletonRow />}
      </RowPositionContext>
    )
  }
  return (
    <RowGroup
      row={row}
      index={index}
      start={start}
      size={size}
      rowHeight={rowHeight ?? size}
      stickyTop={stickyTop}
      stickyBottom={stickyBottom}
      getRowsHeight={getRowsHeight}
      measureElement={groupMeasureElement}
    >
      <RowPositionContext value={groupPosition}>
        {render(row)}
        {detailOpen ? renderDetail(row) : null}
      </RowPositionContext>
    </RowGroup>
  )
})

function RowGroup({
  row,
  index,
  start,
  size,
  rowHeight,
  stickyTop,
  stickyBottom,
  getRowsHeight,
  measureElement,
  children,
}: {
  row: GridRow<RowData>
  index: number
  start: number
  size: number
  rowHeight: number
  stickyTop: number
  stickyBottom: number | undefined
  getRowsHeight: RowPosition["getRowsHeight"]
  measureElement?: (node: Element | null) => void
  children: ReactNode
}) {
  const rowDrag = use(RowDragContext)
  const element = useRef<HTMLDivElement | null>(null)
  const sticky = stickyBottom !== undefined
  const [ownHeight, setOwnHeight] = useState(rowHeight)
  useLayoutEffect(() => {
    const row = element.current?.firstElementChild as HTMLElement | null
    if (sticky && row) setOwnHeight(row.offsetHeight)
  }, [sticky, size, rowHeight])
  // An open Detail Row scrolls away past the edge; its row, sticky inside the group, stays.
  const detailHeight = size - ownHeight
  const [setGlideRef, glideTransform] = useRowGlide(
    start,
    getRowDragShift(rowDrag, row, index, getRowsHeight),
    true
  )
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node
      setGlideRef(node)
      measureElement?.(node)
    },
    [setGlideRef, measureElement]
  )
  return (
    <div
      ref={ref}
      data-index={index}
      data-slot="data-grid-row-group"
      className={sticky ? "bg-background" : undefined}
      style={{
        position: sticky ? "sticky" : "absolute",
        // top, not transform: keeps pinned and merged cells in one stacking context
        top: sticky ? stickyTop - detailHeight : start,
        bottom: sticky ? stickyBottom - detailHeight : undefined,
        zIndex: sticky ? stickyRowZIndex : undefined,
        insetInlineStart: 0,
        minWidth: "100%",
        transform: glideTransform,
      }}
    >
      {children}
    </div>
  )
}
