"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import { use, type ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import {
  CellSpanContext,
  useColumnIndex,
} from "@/components/data-grid/data-grid-context"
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
  const align = cell.column.getDataTypeDefinition().align
  const content =
    children ?? flexRender(cell.column.columnDef.cell, cell.getContext())
  const spansRows = !!span && span.rowSpan > 1
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-rowspan={spansRows ? span.rowSpan : undefined}
      aria-colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
      data-slot="data-grid-cell"
      data-merged={span ? "" : undefined}
      className={cn(
        "flex items-center overflow-hidden px-3",
        align === "end" && "justify-end text-end tabular-nums",
        spansRows && "items-start border-b border-border bg-background",
        className
      )}
      style={{
        flex: "none",
        width: span?.width ?? cell.column.getSize(),
        height: spansRows ? span.height : undefined,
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
