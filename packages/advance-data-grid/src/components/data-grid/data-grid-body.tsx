"use client"

import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import type { PinnedRowsLayout } from "@/headless/use-data-grid-virtualizer"
import {
  RowPositionContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { getColumnWindow } from "@/components/data-grid/column-window"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />

export function DataGridBody<TData extends RowData = RowData>({
  children,
  style,
  ...props
}: DataGridBodyProps<TData>) {
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const columnWindow = {
    columns: layout.columns,
    ...getColumnWindow(layout),
  }
  const measureElement = layout.measureRows
    ? layout.rowVirtualizer.measureElement
    : undefined
  const headerBlockHeight = layout.headerHeight * layout.headerRowCount
  const topHeight = layout.topLayout.height
  const bottomHeight = layout.bottomLayout.height
  const bodyHeight = layout.totalHeight - headerBlockHeight
  const centerStart = layout.headerRowCount + layout.topRows.length
  const bottomStart = centerStart + layout.rows.length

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
        const row = layout.rows[virtualRow.index]
        if (!row) return null
        return (
          <RowSlot
            key={virtualRow.key}
            row={row}
            // re-renders the row when it expands or collapses
            expanded={row.getIsExpanded()}
            render={render}
            index={virtualRow.index}
            ariaRowIndex={centerStart + virtualRow.index + 1}
            start={virtualRow.start}
            size={virtualRow.size}
            measureElement={measureElement}
            minHeight={layout.estimatedRowHeight}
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

interface RowSlotProps extends RowPosition {
  row: GridRow<RowData>
  expanded: boolean
  render: (row: GridRow<RowData>) => ReactNode
}

const RowSlot = memo(function RowSlot({
  row,
  expanded: _expanded,
  render,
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
  return <RowPositionContext value={position}>{render(row)}</RowPositionContext>
})
