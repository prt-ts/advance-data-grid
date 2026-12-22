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
  const grouping = useGridContext("DataGridBody")
    .atoms.grouping.get()
    .join("\n")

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
            // rows keep their identity when grouping changes their cells
            grouping={grouping}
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
  row: GridRow<RowData>
  expanded: boolean
  grouping: string
  render: (row: GridRow<RowData>) => ReactNode
}

const RowSlot = memo(function RowSlot({
  row,
  expanded: _expanded,
  grouping: _grouping,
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
  return <RowPositionContext value={position}>{render(row)}</RowPositionContext>
})
