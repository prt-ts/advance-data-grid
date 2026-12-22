"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { useColumnIndex } from "@/components/data-grid/data-grid-context"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
} from "@/components/data-grid/column-window"
import { cn } from "@/lib/utils"

export interface DataGridCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  cell: GridCell<TData>
}

export function DataGridCell<TData extends RowData = RowData>({
  cell,
  className,
  style,
  children,
  ...props
}: DataGridCellProps<TData>) {
  const columnIndex = useColumnIndex("DataGridCell")
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const wraps = column.getWrapsText()
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-cell"
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden px-3",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))]",
        pinnedEdgeClass,
        className
      )}
      style={{
        flex: "none",
        width: column.getSize(),
        whiteSpace: wraps ? "normal" : "nowrap",
        overflowWrap: wraps ? "anywhere" : undefined,
        ...pinnedColumnStyle(column),
        ...style,
      }}
      {...props}
    >
      {children ?? flexRender(cell.column.columnDef.cell, cell.getContext())}
    </div>
  )
}
