"use client"

import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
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
  ...props
}: DataGridBodyProps<TData>) {
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const window = getColumnWindow(layout)
  const measureElement = layout.measureRows
    ? layout.rowVirtualizer.measureElement
    : undefined

  return (
    <div role="rowgroup" data-slot="data-grid-body" {...props}>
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
            selected={row.getIsSelected()}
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
  return <RowPositionContext value={position}>{render(row)}</RowPositionContext>
})
