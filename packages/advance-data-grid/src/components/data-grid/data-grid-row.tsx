"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridColumn, GridRow } from "@/headless/features"
import {
  getRowCellSlots,
  type GridCellSpanIndex,
} from "@/headless/merged-cells"
import {
  CellSpanContext,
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
  const columns = position.columns as unknown as GridColumn<TData>[]
  const slots = getRowCellSlots<TData>({
    row,
    rowIndex: position.rowIndex,
    columns,
    firstColumn: position.firstColumn,
    lastColumn: position.lastColumn,
    isFirstRenderedRow: position.isFirstRendered,
    spanIndex: position.spanIndex as unknown as GridCellSpanIndex<TData>,
  })
  const spansRows = slots.some(
    (slot) => slot.kind === "cell" && slot.rowSpan > 1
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
        // sticky merged-cell labels ignore transforms, so those rows use top
        top: spansRows ? position.start : 0,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
        transform: spansRows ? undefined : `translateY(${position.start}px)`,
        paddingInlineStart: position.columnOffset,
        zIndex: spansRows ? position.rowCount - position.rowIndex : undefined,
        ...style,
      }}
      {...props}
    >
      {slots.map((slot) => {
        const width = (count: number) => {
          let total = 0
          for (let c = slot.columnIndex; c < slot.columnIndex + count; c++) {
            total += columns[c]?.getSize() ?? 0
          }
          return total
        }
        if (slot.kind === "covered") {
          return (
            <div
              key={`covered-${slot.columnIndex}`}
              aria-hidden
              data-slot="data-grid-covered-cell"
              style={{ flex: "none", width: width(1) }}
            />
          )
        }
        const merged = slot.rowSpan > 1 || slot.colSpan > 1
        const content = (
          <ColumnIndexContext key={slot.cell.id} value={slot.columnIndex}>
            {render(slot.cell)}
          </ColumnIndexContext>
        )
        if (!merged) return content
        return (
          <CellSpanContext
            key={slot.cell.id}
            value={{
              rowSpan: slot.rowSpan,
              colSpan: slot.colSpan,
              width: width(slot.colSpan),
              height: position.measureRows(position.rowIndex, slot.rowSpan),
              rowHeight: position.size,
              stickyTop: position.stickyTop,
            }}
          >
            {content}
          </CellSpanContext>
        )
      })}
    </div>
  )
}
