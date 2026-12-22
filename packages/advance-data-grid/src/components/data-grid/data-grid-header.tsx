"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import { useId, type ComponentProps, type ReactNode } from "react"

import type { GridHeader } from "@/headless/features"
import {
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { DataGridHeaderFilter } from "@/components/data-grid/data-grid-header-filter"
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
  const labelId = useId()
  const ownContent = children === undefined && !header.isPlaceholder
  return (
    <div
      role="columnheader"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-header-cell"
      data-filtered={header.column.getIsFiltered() || undefined}
      aria-labelledby={ownContent ? labelId : undefined}
      className={cn(
        "flex items-center gap-1 overflow-hidden px-3",
        align === "end" && "justify-end text-end",
        className
      )}
      style={{ flex: "none", width: header.getSize(), ...style }}
      {...props}
    >
      {children ??
        (header.isPlaceholder ? null : (
          <>
            <span id={labelId} className="min-w-0 flex-1 truncate">
              {flexRender(header.column.columnDef.header, header.getContext())}
            </span>
            {header.column.getCanFilter() ? (
              <DataGridHeaderFilter header={header} />
            ) : null}
          </>
        ))}
    </div>
  )
}
