"use client"

import { flexRender } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { useColumnIndex } from "@/components/data-grid/data-grid-context"
import { cn } from "@/lib/utils"

export interface DataGridCellProps extends Omit<ComponentProps<"div">, "role"> {
  cell: GridCell<any>
}

export function DataGridCell({
  cell,
  className,
  style,
  children,
  ...props
}: DataGridCellProps) {
  const columnIndex = useColumnIndex("DataGridCell")
  const align = cell.column.getDataTypeDefinition().align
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
      {children ?? flexRender(cell.column.columnDef.cell, cell.getContext())}
    </div>
  )
}
