"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import {
  ColumnIndexContext,
  useRowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { cn } from "@/lib/utils"

export interface DataGridRowProps<TData extends RowData = RowData> extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  row: GridRow<TData>
  children?: (cell: GridCell<TData>) => ReactNode
}

const renderCell = (cell: GridCell<RowData>) => <DataGridCell cell={cell} />

export function DataGridRow<TData extends RowData = RowData>({
  row,
  children,
  className,
  style,
  ...props
}: DataGridRowProps<TData>) {
  const render = (children ?? renderCell) as (
    cell: GridCell<TData>
  ) => ReactNode
  const position = useRowPosition("DataGridRow")
  const cells = row.getAllCellsByColumnId()
  const visible = position.columns.slice(
    position.firstColumn,
    position.lastColumn + 1
  )

  const selectable = row.getCanSelect()

  return (
    <Subscribe
      source={row.table.atoms.rowSelection}
      selector={(selection) => selection[row.id] === true}
    >
      {(selected) => (
        <div
          role="row"
          aria-rowindex={position.ariaRowIndex}
          aria-selected={selectable ? selected : undefined}
          data-selected={selected ? "" : undefined}
          data-slot="data-grid-row"
          className={cn(
            "border-b border-border hover:bg-muted/50 data-selected:bg-muted",
            className
          )}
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
            const cell = cells[column.id] as GridCell<TData> | undefined
            if (!cell) return null
            return (
              <ColumnIndexContext
                key={cell.id}
                value={position.firstColumn + i}
              >
                {render(cell)}
              </ColumnIndexContext>
            )
          })}
        </div>
      )}
    </Subscribe>
  )
}
