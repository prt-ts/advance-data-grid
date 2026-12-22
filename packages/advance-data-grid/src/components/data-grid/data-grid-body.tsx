"use client"

import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance, GridRow } from "@/headless/features"
import {
  RowPositionContext,
  useGridContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { DataGridSkeletonRow } from "@/components/data-grid/data-grid-skeleton"
import {
  renderEmptyState,
  type DataGridEmptyStateContext,
} from "@/components/data-grid/data-grid-empty-state"
import { getColumnWindow } from "@/components/data-grid/column-window"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
  /** Replaces the message shown when there are no rows or no rows match the filters. */
  emptyState?: (context: DataGridEmptyStateContext<TData>) => ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />

export function DataGridBody<TData extends RowData = RowData>({
  children,
  emptyState,
  ...props
}: DataGridBodyProps<TData>) {
  const grid = useGridContext("DataGridBody") as unknown as DataGridInstance<
    TData,
    unknown
  >
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const window = getColumnWindow(layout)

  return (
    <div role="rowgroup" data-slot="data-grid-body" {...props}>
      {layout.loading ? null : renderEmptyState(grid, emptyState)}
      {layout.virtualRows.map((virtualRow) => {
        const row = layout.loading ? null : layout.rows[virtualRow.index]
        if (row === undefined) return null
        return (
          <RowSlot
            key={virtualRow.key}
            row={row}
            render={render}
            ariaRowIndex={layout.headerRowCount + virtualRow.index + 1}
            start={virtualRow.start}
            size={virtualRow.size}
            columns={layout.columns}
            {...window}
          />
        )
      })}
    </div>
  )
}

interface RowSlotProps extends RowPosition {
  /** null draws a Loading Skeleton row. */
  row: GridRow<RowData> | null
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
    ]
  )
  return (
    <RowPositionContext value={position}>
      {row ? render(row) : <DataGridSkeletonRow />}
    </RowPositionContext>
  )
})
