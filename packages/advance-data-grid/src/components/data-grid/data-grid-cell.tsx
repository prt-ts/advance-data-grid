"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import { use, useImperativeHandle, useRef, type ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { useCellFlash } from "@/headless/use-cell-flash"
import {
  CellSpanContext,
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

export function DataGridCell<TData extends RowData = RowData>({
  cell,
  className,
  style,
  children,
  ref,
  ...props
}: DataGridCellProps<TData>) {
  const columnIndex = useColumnIndex("DataGridCell")
  const span = use(CellSpanContext)
  const spansRows = !!span && span.rowSpan > 1
  const element = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => element.current!, [])
  useCellFlash(cell, element)
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const content =
    children ?? flexRender(column.columnDef.cell, cell.getContext())
  const wraps = column.getWrapsText()
  const inner =
    children === undefined &&
    (cell.getIsTreeCell() || cell.getIsDetailToggleCell()) ? (
      <DataGridRowExpander row={cell.row}>{content}</DataGridRowExpander>
    ) : (
      content
    )
  return (
    <div
      ref={element}
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-rowspan={spansRows ? span.rowSpan : undefined}
      aria-colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
      data-slot="data-grid-cell"
      data-merged={span ? "" : undefined}
      data-column-id={column.id}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))] group-data-selected/row:bg-muted",
        spansRows && "items-start border-b border-border bg-background",
        pinnedEdgeClass,
        className
      )}
      style={{
        flex: "none",
        width: span?.width ?? column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        whiteSpace: wraps ? "normal" : "nowrap",
        overflowWrap: wraps ? "anywhere" : undefined,
        ...(spansRows && {
          height: span.height,
          // takes no height in its row, so measured rows ignore it
          alignSelf: "flex-start",
          marginBottom: -span.height,
          // clip, not hidden: hidden would stop the label sticking under the header
          overflow: "clip",
          position: "relative",
          zIndex: 1,
        }),
        ...pinnedColumnStyle(column),
        ...(spansRows && pinned && { zIndex: 3 }),
        ...style,
      }}
      {...props}
    >
      {spansRows ? (
        <div
          data-slot="data-grid-cell-content"
          className="flex items-center"
          style={{
            position: "sticky",
            top: span.stickyTop,
            height: span.rowHeight,
          }}
        >
          {inner}
        </div>
      ) : (
        inner
      )}
    </div>
  )
}
