"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { useColumnIndex } from "@/components/data-grid/data-grid-context"
import { DataGridRowExpander } from "@/components/data-grid/data-grid-row-expander"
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
  const content =
    children ?? flexRender(cell.column.columnDef.cell, cell.getContext())
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-cell"
      className={cn(
        "flex items-center overflow-hidden px-3",
        align === "end" && "justify-end text-end tabular-nums",
        className
      )}
      style={{ flex: "none", width: cell.column.getSize(), ...style }}
      {...props}
    >
      {children === undefined && cell.getIsTreeCell() ? (
        <DataGridRowExpander row={cell.row}>{content}</DataGridRowExpander>
      ) : (
        content
      )}
    </div>
  )
}
