"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridHeader } from "@/headless/features"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { DataGridColumnResizeHandle } from "@/components/data-grid/data-grid-column-resize-handle"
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
        {first && last
          ? leafHeaders.slice(first.index, last.index + 1).map((header, i) => (
              <ColumnIndexContext key={header.id} value={first.index + i}>
                {render(header)}
              </ColumnIndexContext>
            ))
          : null}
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
  return (
    <div
      role="columnheader"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-header-cell"
      data-column-id={header.column.id}
      className={cn(
        "flex items-center overflow-hidden",
        align === "end" && "justify-end text-end",
        className
      )}
      style={{
        position: "relative",
        flex: "none",
        width: header.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...style,
      }}
      {...props}
    >
      {children ??
        (header.isPlaceholder
          ? null
          : flexRender(header.column.columnDef.header, header.getContext()))}
      <DataGridColumnResizeHandle header={header} />
    </div>
  )
}
