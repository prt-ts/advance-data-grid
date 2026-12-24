"use client"

import {
  makeStyles,
  mergeClasses,
  SkeletonItem,
  tokens,
} from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import { usePinnedEdgeClass } from "@/fluent/use-pinned-edge-class"
import { useRowStyles } from "@/fluent/use-row-styles"
import { useSkeletonCell, useSkeletonRow } from "@/shared/use-skeleton-row"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridSkeletonRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (column: GridColumn<TData>) => ReactNode
}

const useStyles = makeStyles({
  cell: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    overflow: "hidden",
  },
  end: { justifyContent: "flex-end" },
  round: { borderRadius: tokens.borderRadiusCircular },
})

const renderSkeletonCell = (column: GridColumn<RowData>) => (
  <DataGridSkeletonCell column={column} />
)

export const DataGridSkeletonRow = forwardRef(function DataGridSkeletonRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridSkeletonRowProps<TData>) {
  const rowStyles = useRowStyles()
  const { rowProps, cells } = useSkeletonRow({
    renderCell: (children ?? renderSkeletonCell) as typeof renderSkeletonCell,
    style,
  })
  return (
    <div
      {...rowProps}
      className={mergeClasses(
        rowStyles.row,
        rowStyles.line,
        rowProps["data-striped"] && rowStyles.stripedRow,
        className
      )}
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
  const styles = useStyles()
  const rowStyles = useRowStyles()
  const { cellProps, kind, pinned, custom, shapes } = useSkeletonCell({
    column,
    style,
  })
  const pinnedEdgeClass = usePinnedEdgeClass(cellProps["data-pinned-edge"])
  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        kind === "number" && styles.end,
        pinned && rowStyles.pinnedCell,
        cellProps["data-striped"] && rowStyles.stripedCell,
        pinnedEdgeClass,
        className
      )}
      {...props}
    >
      {children ??
        custom ??
        shapes.map((shape, index) => (
          <SkeletonItem
            key={index}
            aria-hidden
            className={shape.round ? styles.round : undefined}
            style={shape.style}
          />
        ))}
    </div>
  )
})
