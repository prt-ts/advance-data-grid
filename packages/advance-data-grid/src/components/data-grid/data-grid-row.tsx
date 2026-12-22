"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import {
  ColumnIndexContext,
  useRowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { renderColumnWindow } from "@/components/data-grid/column-window"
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
  const treeData = row.table.getIsTreeData()
  const cells = row.getAllCellsByColumnId()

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
          aria-level={treeData ? row.depth + 1 : undefined}
          aria-expanded={row.getCanExpand() ? row.getIsExpanded() : undefined}
          aria-selected={selectable ? selected : undefined}
          data-selected={selected ? "" : undefined}
          data-slot="data-grid-row"
          className={cn(
            "group/row border-b border-border hover:bg-muted/50 data-selected:bg-muted",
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
            ...style,
          }}
          {...props}
        >
          {renderColumnWindow(position, position.columns, (column, index) => {
            const cell = cells[column.id] as GridCell<TData> | undefined
            if (!cell) return null
            return (
              <ColumnIndexContext key={cell.id} value={index}>
                {render(cell)}
              </ColumnIndexContext>
            )
          })}
        </div>
      )}
    </Subscribe>
  )
}
