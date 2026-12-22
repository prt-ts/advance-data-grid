"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridColumn, GridHeader } from "@/headless/features"
import {
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import {
  getColumnWindow,
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
  renderColumnWindow,
} from "@/components/data-grid/column-window"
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
  const leafHeaders = grid.getHeaderGroups().at(-1)?.headers ?? []
  const headersById = new Map(
    leafHeaders.map((header) => [header.column.id, header])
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
  const column = header.column as GridColumn<RowData>
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  return (
    <div
      role="columnheader"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-header-cell"
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden px-3",
        align === "end" && "justify-end text-end",
        pinned && "bg-muted",
        pinnedEdgeClass,
        className
      )}
      style={{
        flex: "none",
        width: header.getSize(),
        ...pinnedColumnStyle(column),
        ...style,
      }}
      {...props}
    >
      {children ??
        (header.isPlaceholder
          ? null
          : flexRender(header.column.columnDef.header, header.getContext()))}
    </div>
  )
}
