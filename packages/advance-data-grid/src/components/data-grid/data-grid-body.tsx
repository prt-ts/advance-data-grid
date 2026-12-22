"use client"

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import { memo, use, useMemo, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import type { PinnedRowsLayout } from "@/headless/use-data-grid-virtualizer"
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
  const grouping = grid.atoms.grouping.get().join("\n")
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
        selected={row.getIsSelected()}
        grouping={grouping}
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
  const canDragRows = use(RowDragContext).enabled
  const rowIds = useMemo(
    () => (canDragRows ? layout.rows.map((row) => rowDragId(row.id)) : []),
    [canDragRows, layout.rows]
  )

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
              // rows keep their identity when grouping changes their cells
              grouping={grouping}
              render={render}
              index={virtualRow.index}
              ariaRowIndex={centerStart + virtualRow.index + 1}
              start={virtualRow.start}
              size={virtualRow.size}
              measureElement={measureElement}
              minHeight={layout.estimatedRowHeight}
              selected={row?.getIsSelected() ?? false}
              {...columnWindow}
            />
          )
        })}
      </SortableContext>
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
  grouping: string
  render: (row: GridRow<RowData>) => ReactNode
  // re-renders the row when a visible column is resized
  columnSizes: string
  // Busts the memo only; row objects keep identity across selection changes.
  selected: boolean
}

const RowSlot = memo(function RowSlot({
  row,
  expanded: _expanded,
  grouping: _grouping,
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
