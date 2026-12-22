"use client"

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import { memo, use, useMemo, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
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
import {
  getColumnWindow,
  type ColumnWindow,
} from "@/components/data-grid/column-window"
import { rowDragId, RowDragContext } from "@/components/data-grid/data-grid-dnd"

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
  const columnSizes = renderedColumnSizes(window, layout.columns)
  const measureElement = layout.measureRows
    ? layout.rowVirtualizer.measureElement
    : undefined
  const canDragRows = use(RowDragContext).enabled
  const rowIds = useMemo(
    () => (canDragRows ? layout.rows.map((row) => rowDragId(row.id)) : []),
    [canDragRows, layout.rows]
  )

  return (
    <div role="rowgroup" data-slot="data-grid-body" {...props}>
      {layout.loading ? null : renderEmptyState(grid, emptyState)}
      <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
        {layout.virtualRows.map((virtualRow) => {
          const row = layout.loading ? null : layout.rows[virtualRow.index]
          if (row === undefined) return null
          return (
            <RowSlot
              key={virtualRow.key}
              row={row}
              // re-renders the row when it expands or collapses
              expanded={row?.getIsExpanded() ?? false}
              render={render}
              index={virtualRow.index}
              ariaRowIndex={layout.headerRowCount + virtualRow.index + 1}
              start={virtualRow.start}
              size={virtualRow.size}
              measureElement={measureElement}
              minHeight={layout.estimatedRowHeight}
              columns={layout.columns}
              selected={row?.getIsSelected() ?? false}
              {...window}
              columnSizes={columnSizes}
            />
          )
        })}
      </SortableContext>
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
  return (
    <RowPositionContext value={position}>
      {row ? render(row) : <DataGridSkeletonRow />}
    </RowPositionContext>
  )
})
