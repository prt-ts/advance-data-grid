"use client"

import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"
import { pinnedEdgeClass } from "@/components/data-grid/data-grid-classes"
import {
  useGrandTotalCell,
  useGrandTotalRow,
  type DataGridGrandTotalCellProps,
  type DataGridGrandTotalRowProps,
} from "@/shared/use-grand-total"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type {
  DataGridGrandTotalCellProps,
  DataGridGrandTotalRowProps,
} from "@/shared/use-grand-total"

const renderGrandTotalCell = (column: GridColumn<RowData>) => (
  <DataGridGrandTotalCell column={column} />
)

/** The grand-total row: every column's Aggregation over all filtered rows. */
export const DataGridGrandTotalRow = forwardRef(function DataGridGrandTotalRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridGrandTotalRowProps<TData>) {
  const { rowProps, cells } = useGrandTotalRow(
    (children ?? renderGrandTotalCell) as typeof renderGrandTotalCell,
    style
  )
  return (
    <div
      {...rowProps}
      className={cn(
        "group/row border-b border-border bg-muted font-medium",
        className
      )}
      {...props}
    >
      {cells}
    </div>
  )
})

export const DataGridGrandTotalCell = forwardRef(
  function DataGridGrandTotalCell<TData extends RowData = RowData>({
    column,
    className,
    style,
    children,
    ...props
  }: DataGridGrandTotalCellProps<TData>) {
    const { cellProps, align, pinned, content } = useGrandTotalCell(
      column,
      style
    )
    return (
      <div
        {...cellProps}
        className={cn(
          "flex items-center overflow-hidden whitespace-nowrap",
          align === "end" && "justify-end text-end tabular-nums",
          pinned && "bg-muted",
          pinnedEdgeClass,
          className
        )}
        {...props}
      >
        {children ?? content}
      </div>
    )
  }
)
