"use client"

import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import {
  RowPositionContext,
  useGridContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { DataGridDetailRow } from "@/components/data-grid/data-grid-detail-row"
import { getColumnWindow } from "@/components/data-grid/column-window"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
  /** Renders an open Detail Row; defaults to `<DataGridDetailRow row={row} />`. */
  detailRow?: (row: GridRow<TData>) => ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderDetailRow = (row: GridRow<RowData>) => (
  <DataGridDetailRow row={row} />
)

export function DataGridBody<TData extends RowData = RowData>({
  children,
  detailRow,
  ...props
}: DataGridBodyProps<TData>) {
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const window = getColumnWindow(layout)
  const measureElement = layout.measureRows
    ? layout.rowVirtualizer.measureElement
    : undefined
  const grid = useGridContext("DataGridBody")
  const renderDetail = grid.getHasDetailRows()
    ? ((detailRow ?? renderDetailRow) as RowSlotProps["render"])
    : undefined

  return (
    <div role="rowgroup" data-slot="data-grid-body" {...props}>
      {layout.virtualRows.map((virtualRow) => {
        const row = layout.rows[virtualRow.index]
        if (!row) return null
        const detailOpen =
          renderDetail !== undefined && row.getIsDetailRowOpen()
        return (
          <RowSlot
            key={row.id}
            row={row}
            // re-renders the row when it expands or collapses
            expanded={row.getIsExpanded()}
            render={render}
            renderDetail={renderDetail}
            detailOpen={detailOpen}
            groupMeasureElement={layout.rowVirtualizer.measureElement}
            rowHeight={layout.getRowHeight(virtualRow.index)}
            autoHeight={layout.measureRows}
            viewportWidth={detailOpen ? layout.viewportWidth : 0}
            index={virtualRow.index}
            ariaRowIndex={
              layout.headerRowCount +
              virtualRow.index +
              layout.getDetailRowsBefore(virtualRow.index) +
              1
            }
            start={virtualRow.start}
            size={virtualRow.size}
            measureElement={measureElement}
            minHeight={layout.estimatedRowHeight}
            columns={layout.columns}
            {...window}
          />
        )
      })}
    </div>
  )
}

interface RowSlotProps extends RowPosition {
  row: GridRow<RowData>
  expanded: boolean
  render: (row: GridRow<RowData>) => ReactNode
  renderDetail: ((row: GridRow<RowData>) => ReactNode) | undefined
  detailOpen: boolean
  groupMeasureElement: (node: Element | null) => void
  rowHeight: number
  autoHeight: boolean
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
  index,
  ariaRowIndex,
  start,
  size,
  measureElement,
  minHeight,
  columns,
  viewportWidth,
  startCount,
  endCount,
  firstCenter,
  lastCenter,
  leadingGap,
  trailingGap,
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
      size: rowHeight,
      measureElement: undefined,
      inDetailGroup: true,
      autoHeight,
      viewportWidth,
    }),
    [position, rowHeight, autoHeight, viewportWidth]
  )
  if (!renderDetail) {
    return (
      <RowPositionContext value={position}>{render(row)}</RowPositionContext>
    )
  }
  // grids with Detail Rows position and measure a group: the row, then its open Detail Row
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
