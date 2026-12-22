"use client"

import { useDndContext } from "@dnd-kit/core"
import {
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import { ArrowDown, ArrowUp } from "lucide-react"
import {
  useId,
  useMemo,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import type { GridHeader } from "@/headless/features"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { DataGridColumnResizeHandle } from "@/components/data-grid/data-grid-column-resize-handle"
import {
  getColumnWindow,
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
  renderColumnWindow,
} from "@/components/data-grid/column-window"
import {
  isColumnDrag,
  type ColumnDragData,
} from "@/components/data-grid/data-grid-dnd"
import {
  DataGridColumnMenu,
  DataGridColumnMenuButton,
} from "@/components/data-grid/data-grid-column-menu"
import { useColumnMenuController } from "@/components/data-grid/data-grid-column-menu-controller"
import { cn } from "@/lib/utils"

export interface DataGridHeaderProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (header: GridHeader<TData>) => ReactNode
  /** The column menu; default `<DataGridColumnMenu />`, `null` for none. */
  columnMenu?: ReactNode
}

const renderHeaderCell = (header: GridHeader<RowData>) => (
  <DataGridHeaderCell header={header} />
)

export function DataGridHeader<TData extends RowData = RowData>({
  children,
  columnMenu = <DataGridColumnMenu />,
  className,
  style,
  ...props
}: DataGridHeaderProps<TData>) {
  const render = (children ?? renderHeaderCell) as (
    header: GridHeader<TData>
  ) => ReactNode
  const grid = useGridContext("DataGridHeader")
  const layout = useLayoutContext("DataGridHeader")
  const leafHeaders = grid.getHeaderGroups().at(-1)?.headers ?? []
  const headersById = new Map(
    leafHeaders.map((header) => [header.column.id, header])
  )
  const columnIds = useMemo(
    () => layout.columns.map((column) => column.id),
    [layout.columns]
  )

  return (
    <div
      role="rowgroup"
      data-slot="data-grid-header"
      className={cn("bg-muted font-medium", className)}
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1,
        width: layout.totalWidth,
        ...style,
      }}
      {...props}
    >
      <div
        role="row"
        aria-rowindex={layout.headerRowCount}
        className="border-b border-border"
        style={{
          display: "flex",
          height: layout.headerHeight,
        }}
      >
        <SortableContext
          items={columnIds}
          strategy={horizontalListSortingStrategy}
        >
          {renderColumnWindow(
            getColumnWindow(layout),
            layout.columns,
            (column, index) => {
              const header = headersById.get(column.id)
              if (!header) return null
              return (
                <ColumnIndexContext key={header.id} value={index}>
                  {render(header as GridHeader<TData>)}
                </ColumnIndexContext>
              )
            }
          )}
        </SortableContext>
      </div>
      {columnMenu}
    </div>
  )
}

export interface DataGridHeaderCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  header: GridHeader<TData>
}

export function DataGridHeaderCell<TData extends RowData = RowData>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onContextMenu,
  ...props
}: DataGridHeaderCellProps<TData>) {
  const labelId = useId()
  const columnMenu = useColumnMenuController("DataGridHeaderCell")
  const menuTrigger = header.isPlaceholder
    ? "none"
    : header.column.getColumnMenuTrigger()
  const columnIndex = useColumnIndex("DataGridHeaderCell")
  const grid = useGridContext("DataGridHeaderCell")
  const { column } = header
  const align = column.getDataTypeDefinition().align
  const sorted = column.getIsSorted()
  const sortCount = grid.atoms.sorting.get().length
  const label = header.isPlaceholder
    ? null
    : flexRender(column.columnDef.header, header.getContext())
  const pinned = column.getIsPinned()
  const canReorder = column.getCanReorder()
  const dragged = useDndContext().active?.data.current
  const otherRegion = isColumnDrag(dragged) && dragged.pinned !== pinned
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    isDragging,
    isOver,
    activeIndex,
    index,
  } = useSortable({
    id: column.id,
    data: {
      type: "column",
      columnId: column.id,
      pinned,
    } satisfies ColumnDragData,
    disabled: { draggable: !canReorder, droppable: !canReorder || otherRegion },
  })
  const dropPosition =
    isOver && isColumnDrag(dragged) && activeIndex !== index
      ? activeIndex < index
        ? "after"
        : "before"
      : undefined

  return (
    <div
      ref={(node) => {
        setNodeRef(node)
        setActivatorNodeRef(node)
      }}
      role="columnheader"
      aria-colindex={columnIndex + 1}
      aria-labelledby={labelId}
      aria-sort={
        sorted === "asc"
          ? "ascending"
          : sorted === "desc"
            ? "descending"
            : undefined
      }
      aria-description={
        sorted && sortCount > 1
          ? `Sort order ${column.getSortIndex() + 1} of ${sortCount}`
          : undefined
      }
      tabIndex={canReorder ? 0 : undefined}
      data-slot="data-grid-header-cell"
      data-column-id={column.id}
      data-dragging={isDragging || undefined}
      data-drop-position={dropPosition}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "group/header flex items-center gap-1 overflow-hidden",
        align === "end" && "justify-end text-end",
        canReorder &&
          "outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
        isDragging && "opacity-50",
        pinned && "bg-muted",
        pinnedEdgeClass,
        className
      )}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        flex: "none",
        width: header.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...pinnedColumnStyle(column),
        ...style,
      }}
      {...(canReorder ? listeners : undefined)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (menuTrigger === "none" || !isColumnMenuKey(event)) {
          if (canReorder) listeners?.onKeyDown?.(event)
          return
        }
        event.preventDefault()
        event.stopPropagation()
        columnMenu.open(column.id, { keyboard: true })
      }}
      onContextMenu={(event) => {
        onContextMenu?.(event)
        if (columnMenu.isOpenFor(column.id)) event.preventDefault()
        if (event.defaultPrevented) return
        if (menuTrigger !== "both" && menuTrigger !== "contextmenu") return
        event.preventDefault()
        event.stopPropagation()
        const { left } = event.currentTarget.getBoundingClientRect()
        columnMenu.open(column.id, { offsetX: event.clientX - left })
      }}
      {...props}
    >
      <span id={labelId} style={{ display: "contents" }}>
        {children ??
          (column.getCanSort() ? (
            <button
              type="button"
              data-slot="data-grid-sort-button"
              className={cn(
                "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                align === "end" && "flex-row-reverse"
              )}
              onClick={column.getToggleSortingHandler()}
              onKeyDown={(event) => {
                // Native Enter drops Ctrl/Cmd, so sort here with the event's modifiers.
                if (event.key !== "Enter") return
                event.preventDefault()
                column.getToggleSortingHandler()?.(event)
              }}
            >
              <span className="truncate">{label}</span>
              {sorted ? (
                <span
                  aria-hidden
                  data-slot="data-grid-sort-indicator"
                  data-direction={sorted}
                  className="flex flex-none items-center text-muted-foreground"
                >
                  {sorted === "asc" ? (
                    <ArrowUp className="size-3.5" />
                  ) : (
                    <ArrowDown className="size-3.5" />
                  )}
                  {sortCount > 1 ? (
                    <span className="text-xs tabular-nums">
                      {column.getSortIndex() + 1}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </button>
          ) : (
            <span className="min-w-0 flex-1 truncate">{label}</span>
          ))}
      </span>
      {menuTrigger === "both" || menuTrigger === "button" ? (
        <DataGridColumnMenuButton header={header} />
      ) : null}
      {dropPosition ? (
        <span
          aria-hidden
          data-slot="data-grid-drop-indicator"
          className="bg-primary"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            width: 2,
            [dropPosition === "after" ? "insetInlineEnd" : "insetInlineStart"]:
              0,
          }}
        />
      ) : null}
      <DataGridColumnResizeHandle header={header} />
    </div>
  )
}

function isColumnMenuKey(event: KeyboardEvent) {
  return (
    (event.shiftKey && event.key === "F10") ||
    event.key === "ContextMenu" ||
    (event.altKey && event.key === "ArrowDown")
  )
}
