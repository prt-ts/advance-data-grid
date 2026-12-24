"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useRowPosition,
} from "@/shared/data-grid-context"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  renderColumnWindow,
} from "@/shared/column-window"
import { pinnedEdgeClass } from "@/components/data-grid/data-grid-classes"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridGrandTotalRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (column: GridColumn<TData>) => ReactNode
}

const renderGrandTotalCell = (column: GridColumn<RowData>) => (
  <DataGridGrandTotalCell column={column} />
)

/** The grand-total row: every column's Aggregation over all filtered rows. */
export const DataGridGrandTotalRow = forwardRef(function DataGridGrandTotalRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridGrandTotalRowProps<TData>) {
  const render = (children ?? renderGrandTotalCell) as (
    column: GridColumn<RowData>
  ) => ReactNode
  const position = useRowPosition("DataGridGrandTotalRow")

  return (
    <div
      role="row"
      aria-rowindex={position.ariaRowIndex}
      data-slot="data-grid-grand-total-row"
      className={cn(
        "group/row border-b border-border bg-muted font-medium",
        className
      )}
      style={{
        display: "flex",
        position: "absolute",
        top: position.start,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
        ...style,
      }}
      {...props}
    >
      {renderColumnWindow(position, position.columns, (column, index) => (
        <ColumnIndexContext.Provider key={column.id} value={index}>
          {render(column)}
        </ColumnIndexContext.Provider>
      ))}
    </div>
  )
})

export interface DataGridGrandTotalCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  column: GridColumn<TData>
}

export const DataGridGrandTotalCell = forwardRef(
  function DataGridGrandTotalCell<TData extends RowData = RowData>({
    column,
    className,
    style,
    children,
    ...props
  }: DataGridGrandTotalCellProps<TData>) {
    const grid = useGridContext("DataGridGrandTotalCell")
    const columnIndex = useColumnIndex("DataGridGrandTotalCell")
    const position = useRowPosition("DataGridGrandTotalCell")
    const align = column.getDataTypeDefinition().align
    const pinned = column.getIsPinned()
    const value = column.accessorFn
      ? column.formatAggregationValue(column.getAggregationValue())
      : ""
    // the first value column carries the "Total" label when it has no total of its own
    const labelled =
      position.columns.find((other) => other.accessorFn) === column
    const content =
      children ?? (value || (labelled ? grid.getText().grandTotal : ""))
    return (
      <div
        role="gridcell"
        aria-colindex={columnIndex + 1}
        data-slot="data-grid-grand-total-cell"
        data-column-id={column.id}
        data-pinned={pinned || undefined}
        data-pinned-edge={pinnedColumnEdge(column)}
        className={cn(
          "flex items-center overflow-hidden whitespace-nowrap",
          align === "end" && "justify-end text-end tabular-nums",
          pinned && "bg-muted",
          pinnedEdgeClass,
          className
        )}
        style={{
          flex: "none",
          width: column.getSize(),
          boxSizing: "border-box",
          paddingInline: cellPaddingInline,
          ...pinnedColumnStyle(column),
          ...style,
        }}
        {...props}
      >
        {content}
      </div>
    )
  }
)
