"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridCell } from "@/headless/features"
import { DataGridCellEditor } from "@/fluent/data-grid-cell-editor"
import { getToggleCellEditor } from "@/fluent/data-grid-cell-editors"
import { FillHandle, FillPreviewOutline } from "@/fluent/data-grid-fill-handle"
import { DataGridRowExpander } from "@/fluent/data-grid-row-expander"
import { usePinnedEdgeClass } from "@/fluent/use-pinned-edge-class"
import { renderCellContent, type CellContentParts } from "@/shared/cell-content"
import { cellRangeOutlineStyle } from "@/shared/cell-range"
import { ToggleCellEditor } from "@/shared/toggle-cell-editor"
import { useDataGridCell } from "@/shared/use-data-grid-cell"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  cell: {
    display: "flex",
    alignItems: "center",
    overflow: "hidden",
    ":focus": {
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
  opaque: { backgroundColor: "var(--data-grid-row-background)" },
  spansRows: {
    alignItems: "flex-start",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  editing: {
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorCompoundBrandStroke}`,
    outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
  },
  invalid: {
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorStatusDangerBorder2}`,
    outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    ":focus": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStatusDangerBorder2}`,
    },
  },
  saveFailed: {
    outline: `${tokens.strokeWidthThin} solid ${tokens.colorStatusDangerBorder2}`,
    outlineOffset: `calc(${tokens.strokeWidthThin} * -1)`,
  },
  mark: {
    position: "absolute",
    top: 0,
    width: "8px",
    height: "8px",
    pointerEvents: "none",
  },
  topLeft: { left: 0, clipPath: "polygon(0 0, 100% 0, 0 100%)" },
  topRight: { right: 0, clipPath: "polygon(0 0, 100% 0, 100% 100%)" },
  dirtyMark: {
    backgroundColor: tokens.colorStatusWarningBackground3,
    // Windows high contrast replaces background colors
    "@media (forced-colors: active)": { backgroundColor: "Highlight" },
  },
  invalidMark: {
    backgroundColor: tokens.colorStatusDangerBackground3,
    "@media (forced-colors: active)": { backgroundColor: "CanvasText" },
  },
  validatingMark: {
    boxSizing: "border-box",
    insetInlineEnd: 0,
    margin: "2px",
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralForeground3}`,
    borderTopColor: "transparent",
    borderRadius: tokens.borderRadiusCircular,
    animationName: { to: { transform: "rotate(360deg)" } },
    animationDuration: "1s",
    animationIterationCount: "infinite",
    animationTimingFunction: "linear",
    "@media (prefers-reduced-motion: reduce)": { animationName: "none" },
  },
  failed: { color: tokens.colorStatusDangerForeground1 },
  dragging: { opacity: 0.5 },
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
  const {
    cellProps,
    grid,
    align,
    pinned,
    editing,
    toggles,
    wraps,
    dirty,
    validating,
    invalid,
    saveFailed,
    formulaFailed,
    dragged,
    range,
    fillPreview,
    fillHandle,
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
  const rtl = grid.getDirection() === "rtl"
  const toggle = toggles ? getToggleCellEditor(cell) : undefined
  const inner = editing
    ? renderCellContent(contentParts, cell, <DataGridCellEditor cell={cell} />)
    : children !== undefined
      ? children
      : renderCellContent(
          contentParts,
          cell,
          toggle && <ToggleCellEditor cell={cell} editor={toggle} />
        )

  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        align === "end" && styles.end,
        wraps && styles.wraps,
        (pinned || stickyLabelStyle) && styles.opaque,
        stickyLabelStyle && styles.spansRows,
        invalid && styles.invalid,
        saveFailed && !editing && styles.saveFailed,
        editing && styles.editing,
        formulaFailed && styles.failed,
        dragged && styles.dragging,
        pinnedEdgeClass,
        className
      )}
      {...props}
    >
      {dirty ? (
        <span
          aria-hidden
          data-slot="data-grid-dirty-mark"
          className={mergeClasses(
            styles.mark,
            styles.dirtyMark,
            rtl ? styles.topRight : styles.topLeft
          )}
        />
      ) : null}
      {invalid || validating ? (
        <span
          aria-hidden
          data-slot="data-grid-validation-mark"
          className={mergeClasses(
            styles.mark,
            validating ? styles.validatingMark : styles.invalidMark,
            !validating && (rtl ? styles.topLeft : styles.topRight)
          )}
        />
      ) : null}
      {range ? (
        <span
          aria-hidden
          data-slot="data-grid-range-outline"
          className={styles.range}
          style={cellRangeOutlineStyle(range, rtl)}
        />
      ) : null}
      {fillPreview ? <FillPreviewOutline edges={fillPreview} /> : null}
      {fillHandle ? <FillHandle grid={grid} /> : null}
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
