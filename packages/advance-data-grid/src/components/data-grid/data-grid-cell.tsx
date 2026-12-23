"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import {
  use,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type MouseEvent,
} from "react"

import type { GridCell } from "@/headless/features"
import { useCellFlash } from "@/headless/use-cell-flash"
import {
  CellSpanContext,
  cellPaddingInline,
  useColumnIndex,
  useGridContext,
} from "@/components/data-grid/data-grid-context"
import { useIsTabStop } from "@/components/data-grid/data-grid-focus"
import { useFindMatch } from "@/components/data-grid/data-grid-find"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
} from "@/components/data-grid/column-window"
import { DataGridRowExpander } from "@/components/data-grid/data-grid-row-expander"
import { DataGridCellEditor } from "@/components/data-grid/data-grid-cell-editor"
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
  onFocus,
  onDoubleClick,
  ...props
}: DataGridCellProps<TData>) {
  const grid = useGridContext("DataGridCell")
  const columnIndex = useColumnIndex("DataGridCell")
  const { focus, isTabStop } = useIsTabStop(cell.id)
  const editingCell = grid.atoms.editingCell
  const editing = useSyncExternalStore(
    (listener) => {
      const subscription = editingCell.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => cell.getIsEditing(),
    () => cell.getIsEditing()
  )
  const span = use(CellSpanContext)
  const spansRows = !!span && span.rowSpan > 1
  const element = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => element.current!, [])
  useCellFlash(cell, element)
  const findMatch = useFindMatch(cell)
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const content = editing ? (
    <DataGridCellEditor cell={cell} />
  ) : (
    (children ?? flexRender(column.columnDef.cell, cell.getContext()))
  )
  const wraps = column.getWrapsText()
  const inner =
    children !== undefined && !editing ? (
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
      cell.row.getIsGrouped() ? null : cell.getIsTreeCell() ||
      cell.getIsDetailToggleCell() ? (
      <DataGridRowExpander row={cell.row}>{content}</DataGridRowExpander>
    ) : (
      content
    )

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

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    onDoubleClick?.(event)
    if (!event.defaultPrevented && !editing) cell.startEditing()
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
      data-find-match={findMatch}
      data-editing={editing || undefined}
      data-column-id={column.id}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        editing && "outline-2 -outline-offset-2 outline-primary",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))] group-data-selected/row:bg-muted",
        spansRows && "items-start border-b border-border bg-background",
        "data-[find-match=active]:bg-(--data-grid-find-active) data-[find-match=match]:bg-(--data-grid-find-match)",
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
      onDoubleClick={handleDoubleClick}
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
