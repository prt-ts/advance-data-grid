"use client"

import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import type { PinnedRowsLayout } from "@/headless/use-data-grid-virtualizer"
import {
  RowPositionContext,
  useGridContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { DataGridDetailRow } from "@/components/data-grid/data-grid-detail-row"
import { DataGridSkeletonRow } from "@/components/data-grid/data-grid-skeleton"
import {
  renderEmptyState,
  type DataGridEmptyStateContext,
} from "@/components/data-grid/data-grid-empty-state"
import {
  getColumnWindow,
  type ColumnWindow,
} from "@/components/data-grid/column-window"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
  /** Replaces the message shown when there are no rows or no rows match the filters. */
  emptyState?: (context: DataGridEmptyStateContext<TData>) => ReactNode
  /** Renders an open Detail Row; defaults to `<DataGridDetailRow row={row} />`. */
  detailRow?: (row: GridRow<TData>) => ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderDetailRow = (row: GridRow<RowData>) => (
  <DataGridDetailRow row={row} />
)

export function DataGridBody<TData extends RowData = RowData>({
  children,
  emptyState,
  detailRow,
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
  const headerBlockHeight = layout.headerHeight * layout.headerRowCount
  const topHeight = layout.topLayout.height
  const bottomHeight = layout.bottomLayout.height
  const bodyHeight = layout.totalHeight - headerBlockHeight
  const centerStart = layout.headerRowCount + layout.topRows.length
  const bottomStart = centerStart + layout.rows.length + layout.detailRowCount

  const pinnedRows = (
    rows: GridRow<RowData>[],
    pinned: PinnedRowsLayout,
    firstAriaIndex: number
  ) =>
    rows.map((row, i) => (
      <RowSlot
        key={row.id}
        row={row}
        expanded={row.getIsExpanded()}
        selected={row.getIsSelected()}
        render={render}
        index={i}
        ariaRowIndex={firstAriaIndex + i + 1}
        start={pinned.starts[i] ?? 0}
        size={pinned.sizes[i] ?? 0}
        measureElement={pinned.measureElement}
        minHeight={layout.estimatedRowHeight}
        {...columnWindow}
      />
    ))

  return (
    <div
      role="rowgroup"
      data-slot="data-grid-body"
      style={{ height: bodyHeight, ...style }}
      {...props}
    >
      {layout.loading ? null : renderEmptyState(grid, emptyState)}
      {layout.topRows.length > 0 ? (
        <div
          data-slot="data-grid-pinned-rows"
          data-position="top"
          className="bg-background shadow-sm"
          style={{
            position: "sticky",
            top: headerBlockHeight,
            zIndex: 1,
            height: topHeight,
          }}
        >
          {pinnedRows(layout.topRows, layout.topLayout, layout.headerRowCount)}
        </div>
      ) : null}
      {layout.virtualRows.map((virtualRow) => {
        const row = layout.loading ? null : layout.rows[virtualRow.index]
        if (row === undefined) return null
        const detailOpen = Boolean(renderDetail && row?.getIsDetailRowOpen())
        return (
          <RowSlot
            key={row?.id ?? virtualRow.key}
            row={row}
            // re-renders the row when it expands or collapses
            expanded={row?.getIsExpanded() ?? false}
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
            {...columnWindow}
          />
        )
      })}
      {layout.bottomRows.length > 0 ? (
        <>
          <div style={{ height: bodyHeight - topHeight - bottomHeight }} />
          <div
            data-slot="data-grid-pinned-rows"
            data-position="bottom"
            className="bg-background shadow-sm"
            style={{
              position: "sticky",
              bottom: 0,
              zIndex: 1,
              height: bottomHeight,
            }}
          >
            {pinnedRows(layout.bottomRows, layout.bottomLayout, bottomStart)}
          </div>
        </>
      ) : null}
    </div>
  )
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

interface RowSlotProps extends RowPosition {
  /** null draws a Loading Skeleton row. */
  row: GridRow<RowData> | null
  expanded: boolean
  render: (row: GridRow<RowData>) => ReactNode
  // re-renders the row when a visible column is resized
  columnSizes: string
  // Busts the memo only; row objects keep identity across selection changes.
  selected: boolean
  /** Set in grids with Detail Rows: the row and its open Detail Row are positioned and measured as a group. */
  renderDetail?: (row: GridRow<RowData>) => ReactNode
  detailOpen?: boolean
  groupMeasureElement?: (node: Element | null) => void
  rowHeight?: number
  autoHeight?: boolean
}

const RowSlot = memo(function RowSlot({
  row,
  expanded: _expanded,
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
  selected: _selected,
}: RowSlotProps) {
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
    <div
      ref={groupMeasureElement}
      data-index={index}
      data-slot="data-grid-row-group"
      style={{
        position: "absolute",
        top: 0,
        insetInlineStart: 0,
        minWidth: "100%",
        transform: `translateY(${start}px)`,
      }}
    >
      <RowPositionContext value={groupPosition}>
        {render(row)}
        {detailOpen ? renderDetail(row) : null}
      </RowPositionContext>
    </div>
  )
})
