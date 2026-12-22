"use client"

import type { RowData } from "@tanstack/react-table"
import {
  memo,
  useCallback,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react"

import type { GridRow } from "@/headless/features"
import {
  RowPositionContext,
  useGridContext,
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
  const grid = useGridContext("DataGridBody")
  const layout = useLayoutContext("DataGridBody")
  const window = getColumnWindow(layout)
  const firstRow = layout.virtualRows[0]?.index
  const spanIndex = grid.getCellSpanIndex()
  const { rowVirtualizer } = layout
  const measureRows = useCallback(
    (rowIndex: number, count: number) => {
      const measured = rowVirtualizer.measurementsCache
      const top = measured[rowIndex]
      const bottom = measured[rowIndex + count - 1]
      return top && bottom ? bottom.end - top.start : 0
    },
    [rowVirtualizer]
  )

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
            render={render}
            ariaRowIndex={layout.headerRowCount + virtualRow.index + 1}
            start={virtualRow.start}
            size={virtualRow.size}
            columns={layout.columns}
            rowIndex={virtualRow.index}
            isFirstRendered={virtualRow.index === firstRow}
            spanIndex={spanIndex}
            measureRows={measureRows}
            stickyTop={layout.headerHeight * layout.headerRowCount}
            {...window}
          />
        )
      })}
    </div>
  )
}

interface RowSlotProps extends RowPosition {
  row: GridRow<RowData>
  render: (row: GridRow<RowData>) => ReactNode
}

const RowSlot = memo(function RowSlot({
  row,
  render,
  ariaRowIndex,
  start,
  size,
  columns,
  startCount,
  endCount,
  firstCenter,
  lastCenter,
  leadingGap,
  trailingGap,
  rowIndex,
  isFirstRendered,
  spanIndex,
  measureRows,
  stickyTop,
}: RowSlotProps) {
  const position = useMemo(
    () => ({
      ariaRowIndex,
      start,
      size,
      columns,
      startCount,
      endCount,
      firstCenter,
      lastCenter,
      leadingGap,
      trailingGap,
      rowIndex,
      isFirstRendered,
      spanIndex,
      measureRows,
      stickyTop,
    }),
    [
      ariaRowIndex,
      start,
      size,
      columns,
      startCount,
      endCount,
      firstCenter,
      lastCenter,
      leadingGap,
      trailingGap,
      rowIndex,
      isFirstRendered,
      spanIndex,
      measureRows,
      stickyTop,
    ]
  )
  return <RowPositionContext value={position}>{render(row)}</RowPositionContext>
})
