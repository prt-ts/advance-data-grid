"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import type { DataGridSkeletonKind } from "@/headless/data-types"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useColumnStripe,
  useGridContext,
  useRowPosition,
  useRowStripe,
} from "@/shared/data-grid-context"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  renderColumnWindow,
} from "@/shared/column-window"
import { Skeleton } from "@/components/ui/skeleton"
import {
  stripeClass,
  pinnedEdgeClass,
} from "@/components/data-grid/data-grid-classes"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridSkeletonRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (column: GridColumn<TData>) => ReactNode
}

const renderSkeletonCell = (column: GridColumn<RowData>) => (
  <DataGridSkeletonCell column={column} />
)

export const DataGridSkeletonRow = forwardRef(function DataGridSkeletonRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridSkeletonRowProps<TData>) {
  const render = (children ?? renderSkeletonCell) as (
    column: GridColumn<RowData>
  ) => ReactNode
  const position = useRowPosition("DataGridSkeletonRow")
  const striped = useRowStripe(position.index)

  return (
    <div
      role="row"
      aria-rowindex={position.ariaRowIndex}
      aria-busy
      data-slot="data-grid-skeleton-row"
      data-striped={striped}
      className={cn("group/row border-b border-border", stripeClass, className)}
      style={{
        display: "flex",
        position: "absolute",
        top: 0,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
        transform: `translateY(${position.start}px)`,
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

export interface DataGridSkeletonCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  column: GridColumn<TData>
}

export const DataGridSkeletonCell = forwardRef(function DataGridSkeletonCell<
  TData extends RowData = RowData,
>({
  column,
  className,
  style,
  children,
  ...props
}: DataGridSkeletonCellProps<TData>) {
  const columnIndex = useColumnIndex("DataGridSkeletonCell")
  const striped = useColumnStripe(columnIndex)
  const position = useRowPosition("DataGridSkeletonCell")
  const grid = useGridContext("DataGridSkeletonCell")
  const rowIndex = position.ariaRowIndex - grid.getHeaderGroups().length - 1
  const kind = column.getSkeletonKind()
  const custom = column.columnDef.skeleton
  const pinned = column.getIsPinned()
  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-slot="data-grid-skeleton-cell"
      data-column-id={column.id}
      data-skeleton={typeof custom === "function" ? "custom" : kind}
      data-pinned={pinned || undefined}
      data-striped={striped}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center gap-2 overflow-hidden",
        kind === "number" && "justify-end",
        pinned && "bg-background",
        pinned &&
          "group-data-striped/row:[background-image:linear-gradient(var(--data-grid-stripe),var(--data-grid-stripe))]",
        stripeClass,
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
      {children ??
        (typeof custom === "function" ? (
          custom({ column, rowIndex })
        ) : (
          <SkeletonShape kind={kind} variant={rowIndex + columnIndex} />
        ))}
    </div>
  )
})

const textWidths = ["80%", "55%", "70%", "45%", "65%"]

function SkeletonShape({
  kind,
  variant,
}: {
  kind: DataGridSkeletonKind
  variant: number
}) {
  const bar = (width: CSSProperties["width"]) => (
    <Skeleton
      aria-hidden
      className="rounded-full"
      style={{ height: 10, width, maxWidth: "100%" }}
    />
  )
  switch (kind) {
    case "number":
      return bar("40%")
    case "badge":
      return (
        <Skeleton
          aria-hidden
          className="rounded-full"
          style={{ height: 20, width: 56, maxWidth: "100%" }}
        />
      )
    case "checkbox":
      return (
        <Skeleton
          aria-hidden
          className="rounded-sm"
          style={{ height: 16, width: 16, flex: "none" }}
        />
      )
    case "avatar":
      return (
        <>
          <Skeleton
            aria-hidden
            className="rounded-full"
            style={{ height: 24, width: 24, flex: "none" }}
          />
          {bar(textWidths[variant % textWidths.length])}
        </>
      )
    default:
      return bar(textWidths[variant % textWidths.length])
  }
}
