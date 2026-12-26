"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { stripeClass } from "@/components/data-grid/data-grid-classes"
import { useDataGridRow } from "@/shared/use-data-grid-row"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRowProps<TData extends RowData = RowData> extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  row: GridRow<TData>
  children?: (cell: GridCell<TData>) => ReactNode
}

// opaque: other rows scroll under it
const stickyRowClass =
  "bg-background shadow-md hover:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))]"

const renderCell = (cell: GridCell<RowData>) => <DataGridCell cell={cell} />

export const DataGridRow = forwardRef(function DataGridRow<
  TData extends RowData = RowData,
>({ row, children, className, style, ref, ...props }: DataGridRowProps<TData>) {
  const {
    rowProps,
    cells,
    sticky,
    dragging,
    highlightStyle,
    dropIndicatorStyle,
  } = useDataGridRow({ row, children, renderCell, style, ref })
  return (
    <div
      {...rowProps}
      // data-[selected], as shadcn's own data-selected variant only matches "true" and loses to hover
      className={cn(
        "group/row border-b border-border hover:bg-muted/50 data-selected:bg-[color-mix(in_oklab,var(--color-primary)_9%,var(--color-background))]",
        stripeClass,
        sticky && stickyRowClass,
        dragging && "opacity-50",
        className
      )}
      {...props}
    >
      {cells}
      {highlightStyle ? (
        <span
          aria-hidden
          data-slot="data-grid-row-highlight"
          className="hidden bg-primary/10 group-focus-within/row:block"
          style={highlightStyle}
        />
      ) : null}
      {dropIndicatorStyle ? (
        <span
          aria-hidden
          data-slot="data-grid-drop-indicator"
          className="bg-primary"
          style={dropIndicatorStyle}
        />
      ) : null}
    </div>
  )
})
