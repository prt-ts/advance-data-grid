"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import { DataGridCell } from "@/fluent/data-grid-cell"
import { useRowStyles } from "@/fluent/use-row-styles"
import { useDataGridRow } from "@/shared/use-data-grid-row"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  row: {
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
    // shows only in high contrast, where the background doesn't
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      zIndex: 3,
      border: `${tokens.strokeWidthThick} solid ${tokens.colorTransparentStrokeInteractive}`,
      pointerEvents: "none",
    },
  },
  highlight: {
    display: "none",
    backgroundColor: `color-mix(in srgb, ${tokens.colorCompoundBrandStroke} 10%, transparent)`,
  },
  highlighted: {
    ':focus-within > [data-slot="data-grid-row-highlight"]': {
      display: "block",
    },
  },
  focus: {
    display: "none",
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
    outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
  },
  focusable: {
    ':focus-within > [data-slot="data-grid-row-focus"]': { display: "block" },
  },
  sticky: { boxShadow: tokens.shadow4 },
  dragging: { opacity: 0.5 },
  dropIndicator: {
    backgroundColor: tokens.colorCompoundBrandStroke,
    "@media (forced-colors: active)": {
      forcedColorAdjust: "none",
      backgroundColor: "Highlight",
    },
  },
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
>({
  row,
  children,
  className,
  style,
  ref,
  onClick,
  ...props
}: DataGridRowProps<TData>) {
  const styles = useStyles()
  const rowStyles = useRowStyles()
  const {
    rowProps,
    cells,
    sticky,
    dragging,
    highlightStyle,
    focusStyle,
    dropIndicatorStyle,
  } = useDataGridRow({ row, children, renderCell, style, ref, onClick })
  return (
    <div
      {...rowProps}
      className={mergeClasses(
        rowStyles.row,
        rowStyles.line,
        rowProps["data-striped"] && rowStyles.stripedRow,
        styles.row,
        rowProps["data-selected"] !== undefined && styles.selected,
        highlightStyle && styles.highlighted,
        focusStyle && styles.focusable,
        sticky && styles.sticky,
        dragging && styles.dragging,
        className
      )}
      {...props}
    >
      {cells}
      {highlightStyle ? (
        <span
          aria-hidden
          data-slot="data-grid-row-highlight"
          className={styles.highlight}
          style={highlightStyle}
        />
      ) : null}
      {focusStyle ? (
        <span
          aria-hidden
          data-slot="data-grid-row-focus"
          className={styles.focus}
          style={focusStyle}
        />
      ) : null}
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
