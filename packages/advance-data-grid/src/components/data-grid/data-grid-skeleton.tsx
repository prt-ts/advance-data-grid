"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import { useSkeletonCell, useSkeletonRow } from "@/shared/use-skeleton-row"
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
  const { rowProps, cells } = useSkeletonRow({
    renderCell: (children ?? renderSkeletonCell) as typeof renderSkeletonCell,
    style,
  })
  return (
    <div
      {...rowProps}
      className={cn("group/row border-b border-border", stripeClass, className)}
      {...props}
    >
      {cells}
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
  const { cellProps, kind, pinned, custom, shapes } = useSkeletonCell({
    column,
    style,
  })
  return (
    <div
      {...cellProps}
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
      {...props}
    >
      {children ??
        custom ??
        shapes.map((shape, index) => (
          <Skeleton
            key={index}
            aria-hidden
            className={shape.round ? "rounded-full" : "rounded-sm"}
            style={shape.style}
          />
        ))}
    </div>
  )
})
