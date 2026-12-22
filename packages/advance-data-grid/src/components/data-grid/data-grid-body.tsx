"use client"

import type { RowData } from "@tanstack/react-table"
import {
  memo,
  useCallback,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react"

import type { GridColumn, GridRow } from "@/headless/features"
import {
  RowPositionContext,
  useGridContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import {
  getColumnWindow,
  type ColumnWindow,
} from "@/components/data-grid/column-window"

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
  const grid = useGridContext("DataGridBody")
  const layout = useLayoutContext("DataGridBody")
  const window = getColumnWindow(layout)
  const columnSizes = renderedColumnSizes(window, layout.columns)
  const measureElement = layout.measureRows
    ? layout.rowVirtualizer.measureElement
    : undefined
  const firstRow = layout.virtualRows[0]?.index
  const spanIndex = grid.getCellSpanIndex()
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
  const spanLayout =
    layout.measureRows && Object.keys(spanIndex.rowSpans).length > 0
      ? layout.totalHeight
      : 0

  return (
    <div
      role="rowgroup"
      data-slot="data-grid-body"
      style={{ isolation: "isolate", ...style }}
      {...props}
    >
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
            ariaRowIndex={layout.headerRowCount + virtualRow.index + 1}
            start={virtualRow.start}
            size={virtualRow.size}
            measureElement={measureElement}
            minHeight={layout.estimatedRowHeight}
            columns={layout.columns}
            isFirstRendered={virtualRow.index === firstRow}
            spanIndex={spanIndex}
            getRowsHeight={getRowsHeight}
            stickyTop={layout.headerHeight * layout.headerRowCount}
            spanLayout={spanLayout}
            {...window}
            columnSizes={columnSizes}
          />
        )
      })}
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
  row: GridRow<RowData>
  expanded: boolean
  render: (row: GridRow<RowData>) => ReactNode
  // re-renders the row when a visible column is resized
  columnSizes: string
  // re-renders rows drawing merged cells when measured row heights change
  spanLayout: number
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
  isFirstRendered,
  spanIndex,
  getRowsHeight,
  stickyTop,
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
      isFirstRendered,
      spanIndex,
      getRowsHeight,
      stickyTop,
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
      getRowsHeight,
      stickyTop,
    ]
  )
  return <RowPositionContext value={position}>{render(row)}</RowPositionContext>
})
