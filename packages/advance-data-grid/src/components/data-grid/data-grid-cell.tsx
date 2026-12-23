"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import {
  use,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
} from "react"

import type { GridCell } from "@/headless/features"
import { useCellFlash } from "@/headless/use-cell-flash"
import {
  CellSpanContext,
  cellPaddingInline,
  ColumnDragContext,
  useColumnIndex,
  useGridContext,
} from "@/components/data-grid/data-grid-context"
import { useIsTabStop } from "@/components/data-grid/data-grid-focus"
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

/** What a cell shows without custom children: the column's `cell` plus group and tree expanders. */
export function defaultCellContent<TData extends RowData>(
  cell: GridCell<TData>
): ReactNode {
  const content = flexRender(cell.column.columnDef.cell, cell.getContext())
  if (cell.getIsGrouped()) {
    return (
      <DataGridRowExpander row={cell.row} indent={0}>
        {content}{" "}
        <span
          data-slot="data-grid-group-count"
          className="text-muted-foreground tabular-nums"
        >
          ({formatCount(cell.row.getGroupChildCount(), cell.table)})
        </span>
      </DataGridRowExpander>
    )
  }
  if (cell.getIsPlaceholder() || cell.row.getIsGrouped()) return null
  if (cell.getIsTreeCell() || cell.getIsDetailToggleCell()) {
    return <DataGridRowExpander row={cell.row}>{content}</DataGridRowExpander>
  }
  return content
}

export function DataGridCell<TData extends RowData = RowData>({
  cell,
  className,
  style,
  children,
  ref,
  onFocus,
  ...props
}: DataGridCellProps<TData>) {
  const grid = useGridContext("DataGridCell")
  const columnIndex = useColumnIndex("DataGridCell")
  const { focus, isTabStop } = useIsTabStop(cell.id)
  const span = use(CellSpanContext)
  const spansRows = !!span && span.rowSpan > 1
  const element = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => element.current!, [])
  useCellFlash(cell, element)
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const wraps = column.getWrapsText()
  const inner = children !== undefined ? children : defaultCellContent(cell)
  const dragged = use(ColumnDragContext)?.has(column.id) === true

  const cellRef = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node
      if (!node) return
      return () => {
        element.current = null
        if (node.contains(document.activeElement)) focus.park()
      }
    },
    [focus]
  )

  useLayoutEffect(() => {
    const node = element.current
    if (!isTabStop || !focus.isActive() || !node) return
    if (!node.contains(document.activeElement)) {
      node.focus({ preventScroll: true })
    }
  }, [focus, isTabStop])

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event)
    if (!isTabStop) grid.setFocusedCell(cell.row.id, cell.column.id)
  }

  return (
    <div
      ref={cellRef}
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-rowspan={spansRows ? span.rowSpan : undefined}
      aria-colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
      tabIndex={isTabStop ? 0 : -1}
      data-slot="data-grid-cell"
      data-merged={span ? "" : undefined}
      data-column-id={column.id}
      data-dragging={dragged || undefined}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))] group-data-selected/row:bg-muted",
        spansRows && "items-start border-b border-border bg-background",
        dragged && "opacity-50",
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
      onFocus={handleFocus}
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
