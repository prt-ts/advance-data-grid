"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell } from "@/headless/features"
import { DataGridCellEditor } from "@/fluent/data-grid-cell-editor"
import { DataGridRowExpander } from "@/fluent/data-grid-row-expander"
import { usePinnedEdgeClass } from "@/fluent/use-pinned-edge-class"
import { useRowStyles } from "@/fluent/use-row-styles"
import { renderCellContent, type CellContentParts } from "@/shared/cell-content"
import { cellRangeOutlineStyle } from "@/shared/cell-range"
import { useDataGridCell } from "@/shared/use-data-grid-cell"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  cell: {
    display: "flex",
    alignItems: "center",
    overflow: "hidden",
    // above the row's line
    ":focus": {
      position: "relative",
      zIndex: 1,
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  end: {
    justifyContent: "flex-end",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  wraps: { alignItems: "flex-start", paddingBlock: tokens.spacingVerticalS },
  spansRows: { alignItems: "flex-start" },
  editing: {
    position: "relative",
    zIndex: 1,
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorCompoundBrandStroke}`,
    outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
  },
  failed: { color: tokens.colorStatusDangerForeground1 },
  dragging: { opacity: 0.5 },
  found: {
    backgroundColor: tokens.colorPaletteYellowBackground2,
    color: tokens.colorNeutralForeground1,
    boxShadow: `inset 0 0 0 ${tokens.strokeWidthThin} ${tokens.colorPaletteYellowBorderActive}`,
    "@media (forced-colors: active)": {
      outline: `${tokens.strokeWidthThin} dashed Highlight`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  foundActive: {
    backgroundColor: tokens.colorPaletteMarigoldBackground2,
    boxShadow: `inset 0 0 0 ${tokens.strokeWidthThick} ${tokens.colorCompoundBrandStroke}`,
    "@media (forced-colors: active)": {
      outline: `${tokens.strokeWidthThick} solid Highlight`,
    },
  },
  stickyLabel: { display: "flex", alignItems: "center" },
  range: {
    boxSizing: "border-box",
    color: tokens.colorCompoundBrandStroke,
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      backgroundColor: "currentColor",
      opacity: 0.1,
    },
  },
})

export interface DataGridCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  cell: GridCell<TData>
}

const contentParts: CellContentParts = {
  expander: (row, children, options) => (
    <DataGridRowExpander row={row} {...options}>
      {children}
    </DataGridRowExpander>
  ),
  groupCount: (count) => <span data-slot="data-grid-group-count">{count}</span>,
}

export function defaultCellContent<TData extends RowData>(
  cell: GridCell<TData>,
  content?: ReactNode
) {
  return renderCellContent(contentParts, cell, content)
}

export const DataGridCell = forwardRef(function DataGridCell<
  TData extends RowData = RowData,
>({
  cell,
  className,
  style,
  children,
  ref,
  onFocus,
  onDoubleClick,
  onMouseDown,
  onMouseEnter,
  ...props
}: DataGridCellProps<TData>) {
  const styles = useStyles()
  const rowStyles = useRowStyles()
  const {
    cellProps,
    grid,
    align,
    pinned,
    editing,
    wraps,
    formulaFailed,
    dragged,
    range,
    stickyLabelStyle,
  } = useDataGridCell({
    cell,
    style,
    ref,
    onFocus,
    onDoubleClick,
    onMouseDown,
    onMouseEnter,
  })
  const pinnedEdgeClass = usePinnedEdgeClass(cellProps["data-pinned-edge"])
  const findMatch = cellProps["data-find-match"]
  const inner = editing
    ? defaultCellContent(cell, <DataGridCellEditor cell={cell} />)
    : children !== undefined
      ? children
      : defaultCellContent(cell)

  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        align === "end" && styles.end,
        wraps && styles.wraps,
        (pinned || stickyLabelStyle) && rowStyles.pinnedCell,
        cellProps["data-striped"] && rowStyles.stripedCell,
        stickyLabelStyle && styles.spansRows,
        findMatch && styles.found,
        findMatch === "active" && styles.foundActive,
        editing && styles.editing,
        formulaFailed && styles.failed,
        dragged && styles.dragging,
        pinnedEdgeClass,
        className
      )}
      {...props}
    >
      {range ? (
        <span
          aria-hidden
          data-slot="data-grid-range-outline"
          className={styles.range}
          style={cellRangeOutlineStyle(range, grid.getDirection() === "rtl")}
        />
      ) : null}
      {stickyLabelStyle ? (
        <div
          data-slot="data-grid-cell-content"
          className={styles.stickyLabel}
          style={stickyLabelStyle}
        >
          {inner}
        </div>
      ) : (
        inner
      )}
    </div>
  )
})
