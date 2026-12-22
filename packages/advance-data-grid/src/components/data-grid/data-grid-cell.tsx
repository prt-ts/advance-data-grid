"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import {
  cellPaddingInline,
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
  const align = cell.column.getDataTypeDefinition().align
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-cell"
      data-column-id={cell.column.id}
      className={cn(
        "flex items-center overflow-hidden",
        align === "end" && "justify-end text-end tabular-nums",
        className
      )}
      style={{
        flex: "none",
        width: cell.column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...style,
      }}
      {...props}
    >
      {children ?? flexRender(cell.column.columnDef.cell, cell.getContext())}
    </div>
  )
}
