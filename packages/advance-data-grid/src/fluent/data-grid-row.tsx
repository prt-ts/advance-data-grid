"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import { DataGridCell } from "@/fluent/data-grid-cell"
import { useDataGridRow } from "@/shared/use-data-grid-row"
import { forwardRef } from "@/lib/forward-ref"

// a variable, so cells that need an opaque background follow their row's
const useStyles = makeStyles({
  row: {
    "--data-grid-row-background": tokens.colorNeutralBackground1,
    boxSizing: "border-box",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: "var(--data-grid-row-background)",
    color: tokens.colorNeutralForeground1,
    ":hover": {
      "--data-grid-row-background": tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground1Hover,
    },
  },
  selected: {
    "--data-grid-row-background": tokens.colorBrandBackground2,
    ":hover": {
      "--data-grid-row-background": tokens.colorBrandBackground2Hover,
      color: tokens.colorNeutralForeground1,
    },
  },
  sticky: { boxShadow: tokens.shadow4 },
  dragging: { opacity: 0.5 },
  dropIndicator: { backgroundColor: tokens.colorCompoundBrandStroke },
})

export interface DataGridRowProps<TData extends RowData = RowData> extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  row: GridRow<TData>
  children?: (cell: GridCell<TData>) => ReactNode
}

const renderCell = (cell: GridCell<RowData>) => <DataGridCell cell={cell} />

export const DataGridRow = forwardRef(function DataGridRow<
  TData extends RowData = RowData,
>({ row, children, className, style, ref, ...props }: DataGridRowProps<TData>) {
  const styles = useStyles()
  const { rowProps, cells, sticky, dragging, dropIndicatorStyle } =
    useDataGridRow({ row, children, renderCell, style, ref })
  return (
    <div
      {...rowProps}
      className={mergeClasses(
        styles.row,
        rowProps["data-selected"] !== undefined && styles.selected,
        sticky && styles.sticky,
        dragging && styles.dragging,
        className
      )}
      {...props}
    >
      {cells}
      {dropIndicatorStyle ? (
        <span
          aria-hidden
          data-slot="data-grid-drop-indicator"
          className={styles.dropIndicator}
          style={dropIndicatorStyle}
        />
      ) : null}
    </div>
  )
})
