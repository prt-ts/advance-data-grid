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
import { renderColumnRanges } from "@/components/data-grid/column-window"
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
  const spanIndex = position.spanIndex as unknown as GridCellSpanIndex<TData>
  const widthOf = (first: number, count: number) => {
    let total = 0
    for (let c = first; c < first + count; c++) {
      total += columns[c]?.getSize() ?? 0
    }
    return total
  }

  return (
    <div
      role="row"
      aria-rowindex={position.ariaRowIndex}
      data-slot="data-grid-row"
      className={cn(
        "group/row border-b border-border hover:bg-muted/50",
        className
      )}
      style={{
        display: "flex",
        position: "absolute",
        // top, not transform: keeps pinned and merged cells in one stacking context
        top: position.start,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
        ...style,
      }}
      {...props}
    >
      {renderColumnRanges(position, columns.length, (first, last) =>
        getRowCellSlots({
          row,
          rowIndex: position.rowIndex,
          columns,
          firstColumn: first,
          lastColumn: last,
          isFirstRenderedRow: position.isFirstRendered,
          spanIndex,
        }).map((slot) => {
          if (slot.kind === "covered") {
            return (
              <div
                key={`covered-${slot.columnIndex}`}
                aria-hidden
                data-slot="data-grid-covered-cell"
                style={{ flex: "none", width: widthOf(slot.columnIndex, 1) }}
              />
            )
          }
          const content = (
            <ColumnIndexContext key={slot.cell.id} value={slot.columnIndex}>
              {render(slot.cell)}
            </ColumnIndexContext>
          )
          if (slot.rowSpan === 1 && slot.colSpan === 1) return content
          return (
            <CellSpanContext
              key={slot.cell.id}
              value={{
                rowSpan: slot.rowSpan,
                colSpan: slot.colSpan,
                width: widthOf(slot.columnIndex, slot.colSpan),
                height: position.measureRows(position.rowIndex, slot.rowSpan),
                rowHeight: position.size,
                stickyTop: position.stickyTop,
              }}
            >
              {content}
            </CellSpanContext>
          )
        })
      )}
    </div>
  )
}
