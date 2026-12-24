"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"
import { usePinnedEdgeClass } from "@/fluent/use-pinned-edge-class"
import {
  useGrandTotalCell,
  useGrandTotalRow,
  type DataGridGrandTotalCellProps,
  type DataGridGrandTotalRowProps,
} from "@/shared/use-grand-total"
import { forwardRef } from "@/lib/forward-ref"

export type {
  DataGridGrandTotalCellProps,
  DataGridGrandTotalRowProps,
} from "@/shared/use-grand-total"

const useStyles = makeStyles({
  row: {
    boxSizing: "border-box",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  cell: {
    display: "flex",
    alignItems: "center",
    overflow: "hidden",
    whiteSpace: "nowrap",
  },
  end: {
    justifyContent: "flex-end",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  opaque: { backgroundColor: tokens.colorNeutralBackground2 },
})

const renderGrandTotalCell = (column: GridColumn<RowData>) => (
  <DataGridGrandTotalCell column={column} />
)

/** The grand-total row: every column's Aggregation over all filtered rows. */
export const DataGridGrandTotalRow = forwardRef(function DataGridGrandTotalRow<
  TData extends RowData = RowData,
>({ children, className, style, ...props }: DataGridGrandTotalRowProps<TData>) {
  const { rowProps, cells } = useGrandTotalRow(
    (children ?? renderGrandTotalCell) as typeof renderGrandTotalCell,
    style
  )
  return (
    <div
      {...rowProps}
      className={mergeClasses(useStyles().row, className)}
      {...props}
    >
      {cells}
    </div>
  )
})

export const DataGridGrandTotalCell = forwardRef(
  function DataGridGrandTotalCell<TData extends RowData = RowData>({
    column,
    className,
    style,
    children,
    ...props
  }: DataGridGrandTotalCellProps<TData>) {
    const { cellProps, align, pinned, content } = useGrandTotalCell(
      column,
      style
    )
    const styles = useStyles()
    const pinnedEdgeClass = usePinnedEdgeClass(cellProps["data-pinned-edge"])
    return (
      <div
        {...cellProps}
        className={mergeClasses(
          styles.cell,
          align === "end" && styles.end,
          pinned && styles.opaque,
          pinnedEdgeClass,
          className
        )}
        {...props}
      >
        {children ?? content}
      </div>
    )
  }
)
