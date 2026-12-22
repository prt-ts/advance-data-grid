"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { useColumnIndex } from "@/components/data-grid/data-grid-context"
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
  const align = cell.column.getDataTypeDefinition().align
  const wraps = cell.column.getWrapsText()
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-cell"
      className={cn(
        "flex items-center overflow-hidden px-3",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        className
      )}
      style={{
        flex: "none",
        width: cell.column.getSize(),
        whiteSpace: wraps ? "normal" : "nowrap",
        overflowWrap: wraps ? "anywhere" : undefined,
        ...style,
      }}
      {...props}
    >
      {children ?? flexRender(cell.column.columnDef.cell, cell.getContext())}
    </div>
  )
}
