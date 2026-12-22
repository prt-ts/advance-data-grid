"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import { useImperativeHandle, useRef, type ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { useCellFlash } from "@/headless/use-cell-flash"
import {
  cellPaddingInline,
  useColumnIndex,
} from "@/components/data-grid/data-grid-context"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
} from "@/components/data-grid/column-window"
import { DataGridRowExpander } from "@/components/data-grid/data-grid-row-expander"
import { cn } from "@/lib/utils"

export interface DataGridCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  cell: GridCell<TData>
}

const formatCount = (
  count: number,
  grid: { getLocale: () => string | undefined }
) => new Intl.NumberFormat(grid.getLocale()).format(count)

export function DataGridCell<TData extends RowData = RowData>({
  cell,
  className,
  style,
  children,
  ref,
  ...props
}: DataGridCellProps<TData>) {
  const columnIndex = useColumnIndex("DataGridCell")
  const element = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => element.current!, [])
  useCellFlash(cell, element)
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const content =
    children ?? flexRender(column.columnDef.cell, cell.getContext())
  const wraps = column.getWrapsText()
  return (
    <div
      ref={element}
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-cell"
      data-column-id={column.id}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))] group-data-selected/row:bg-muted",
        pinnedEdgeClass,
        className
      )}
      style={{
        flex: "none",
        width: column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        whiteSpace: wraps ? "normal" : "nowrap",
        overflowWrap: wraps ? "anywhere" : undefined,
        ...pinnedColumnStyle(column),
        ...style,
      }}
      {...props}
    >
      {children !== undefined ? (
        children
      ) : cell.getIsGrouped() ? (
        <DataGridRowExpander row={cell.row} indent={0}>
          {content}{" "}
          <span
            data-slot="data-grid-group-count"
            className="text-muted-foreground tabular-nums"
          >
            ({formatCount(cell.row.getGroupChildCount(), cell.table)})
          </span>
        </DataGridRowExpander>
      ) : cell.getIsPlaceholder() ||
        cell.row.getIsGrouped() ? null : cell.getIsTreeCell() ? (
        <DataGridRowExpander row={cell.row}>{content}</DataGridRowExpander>
      ) : (
        content
      )}
    </div>
  )
}
