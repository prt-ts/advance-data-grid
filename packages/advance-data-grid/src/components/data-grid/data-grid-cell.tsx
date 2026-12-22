"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import { use, type ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import {
  CellSpanContext,
  useColumnIndex,
} from "@/components/data-grid/data-grid-context"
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
  const span = use(CellSpanContext)
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const spansRows = !!span && span.rowSpan > 1
  const content =
    children ?? flexRender(cell.column.columnDef.cell, cell.getContext())
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-rowspan={spansRows ? span.rowSpan : undefined}
      aria-colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
      data-slot="data-grid-cell"
      data-merged={span ? "" : undefined}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden px-3",
        align === "end" && "justify-end text-end tabular-nums",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))]",
        spansRows && "items-start border-b border-border bg-background",
        pinnedEdgeClass,
        className
      )}
      style={{
        flex: "none",
        width: span?.width ?? column.getSize(),
        ...(spansRows && {
          height: span.height,
          // clip, not hidden: hidden would stop the label sticking under the header
          overflow: "clip",
          position: "relative",
          zIndex: 1,
        }),
        ...pinnedColumnStyle(column),
        ...(spansRows && pinned && { zIndex: 3 }),
        ...style,
      }}
      {...props}
    >
      {spansRows ? (
        <div
          data-slot="data-grid-cell-content"
          className="flex items-center"
          style={{
            position: "sticky",
            top: span.stickyTop,
            height: span.rowHeight,
          }}
        >
          {content}
        </div>
      ) : (
        content
      )}
    </div>
  )
}
