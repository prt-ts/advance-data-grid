"use client"

import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import {
  ColumnIndexContext,
  useRowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { cn } from "@/lib/utils"

export interface DataGridRowProps extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  row: GridRow<any>
  children?: (cell: GridCell<any>) => ReactNode
}

const renderCell = (cell: GridCell<any>) => <DataGridCell cell={cell} />

export function DataGridRow({
  row,
  children = renderCell,
  className,
  style,
  ...props
}: DataGridRowProps) {
  const position = useRowPosition("DataGridRow")
  const cells = row.getAllCellsByColumnId()
  const visible = position.columns.slice(
    position.firstColumn,
    position.lastColumn + 1
  )

  return (
    <div
      role="row"
      aria-rowindex={position.ariaRowIndex}
      data-slot="data-grid-row"
      className={cn("border-b border-border hover:bg-muted/50", className)}
      style={{
        display: "flex",
        position: "absolute",
        top: 0,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
        transform: `translateY(${position.start}px)`,
        paddingInlineStart: position.columnOffset,
        ...style,
      }}
      {...props}
    >
      {visible.map((column, i) => {
        const cell = cells[column.id]
        if (!cell) return null
        return (
          <ColumnIndexContext key={cell.id} value={position.firstColumn + i}>
            {children(cell)}
          </ColumnIndexContext>
        )
      })}
    </div>
  )
}
