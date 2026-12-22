"use client"

import {
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import { useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridHeader } from "@/headless/features"
import {
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import {
  isColumnDrag,
  type ColumnDragData,
} from "@/components/data-grid/data-grid-dnd"
import { cn } from "@/lib/utils"

export interface DataGridHeaderProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (header: GridHeader<TData>) => ReactNode
}

const renderHeaderCell = (header: GridHeader<RowData>) => (
  <DataGridHeaderCell header={header} />
)

export function DataGridHeader<TData extends RowData = RowData>({
  children,
  className,
  style,
  ...props
}: DataGridHeaderProps<TData>) {
  const render = (children ?? renderHeaderCell) as (
    header: GridHeader<TData>
  ) => ReactNode
  const grid = useGridContext("DataGridHeader")
  const layout = useLayoutContext("DataGridHeader")
  const leafHeaders = (grid.getHeaderGroups().at(-1)?.headers ??
    []) as GridHeader<TData>[]
  const first = layout.virtualColumns[0]
  const last = layout.virtualColumns.at(-1)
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
          paddingInlineStart: first?.start ?? 0,
        }}
      >
        <SortableContext
          items={columnIds}
          strategy={horizontalListSortingStrategy}
        >
          {first && last
            ? leafHeaders
                .slice(first.index, last.index + 1)
                .map((header, i) => (
                  <ColumnIndexContext key={header.id} value={first.index + i}>
                    {render(header)}
                  </ColumnIndexContext>
                ))
            : null}
        </SortableContext>
      </div>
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
  ...props
}: DataGridHeaderCellProps<TData>) {
  const columnIndex = useColumnIndex("DataGridHeaderCell")
  const align = header.column.getDataTypeDefinition().align
  const canReorder = header.column.getCanReorder()
  const {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
    isOver,
    active,
    activeIndex,
    index,
  } = useSortable({
    id: header.column.id,
    data: {
      type: "column",
      columnId: header.column.id,
    } satisfies ColumnDragData,
    disabled: !canReorder,
  })
  const dropPosition =
    isOver && isColumnDrag(active?.data.current) && activeIndex !== index
      ? activeIndex < index
        ? "after"
        : "before"
      : undefined

  return (
    <div
      ref={setNodeRef}
      role="columnheader"
      aria-colindex={columnIndex + 1}
      aria-describedby={canReorder ? attributes["aria-describedby"] : undefined}
      tabIndex={canReorder ? 0 : undefined}
      data-slot="data-grid-header-cell"
      data-dragging={isDragging || undefined}
      data-drop-position={dropPosition}
      className={cn(
        "flex items-center overflow-hidden px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
        align === "end" && "justify-end text-end",
        isDragging && "opacity-50",
        className
      )}
      style={{
        position: "relative",
        flex: "none",
        width: header.getSize(),
        ...style,
      }}
      {...(canReorder ? listeners : undefined)}
      {...props}
    >
      {children ??
        (header.isPlaceholder
          ? null
          : flexRender(header.column.columnDef.header, header.getContext()))}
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
    </div>
  )
}
