"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell } from "@/headless/features"
import { DataGridCellEditor } from "@/fluent/data-grid-cell-editor"
import { DataGridEditorIcon } from "@/fluent/data-grid-editor-icon"
import { getIdleEditorIcon } from "@/shared/resolve-cell-editor"
import { resolveCellEditor } from "@/fluent/data-grid-cell-editors"
import { getToggleCellEditor } from "@/fluent/data-grid-cell-editors"
import { FillHandle, FillPreviewOutline } from "@/fluent/data-grid-fill-handle"
import { DataGridRowExpander } from "@/fluent/data-grid-row-expander"
import { useCellEdgeClass } from "@/fluent/use-cell-edge-class"
import { useRowStyles } from "@/fluent/use-row-styles"
import { renderCellContent, type CellContentParts } from "@/shared/cell-content"
import { cellRangeOutlineStyle } from "@/shared/cell-range"
import { ToggleCellEditor } from "@/shared/toggle-cell-editor"
import { useDataGridCell } from "@/shared/use-data-grid-cell"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  besideIcon: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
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
  focusInRange: {
    ":focus": {
      outline: `${tokens.strokeWidthThin} solid color-mix(in srgb, ${tokens.colorCompoundBrandStroke} 80%, transparent)`,
      outlineOffset: `calc(${tokens.strokeWidthThin} * -1)`,
    },
  },
  focusOnRow: { ":focus": { outline: "none" } },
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
  editingAside: {
    outline: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    outlineOffset: `calc(${tokens.strokeWidthThin} * -1)`,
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
    editingAside,
    toggles,
    wraps,
    dirty,
    validating,
    invalid,
    saveFailed,
    formulaFailed,
    dragged,
    focusOnRow,
    range,
    focusInRange,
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
  const cellEdgeClass = useCellEdgeClass(cellProps)
  const findMatch = cellProps["data-find-match"]
  const rtl = grid.getDirection() === "rtl"
  const toggle = toggles ? getToggleCellEditor(cell) : undefined
  const content = editing
    ? defaultCellContent(cell, <DataGridCellEditor cell={cell} />)
    : children !== undefined
      ? children
      : defaultCellContent(
          cell,
          toggle && <ToggleCellEditor cell={cell} editor={toggle} />
        )

  const idleIcon = editing
    ? undefined
    : getIdleEditorIcon(cell, resolveCellEditor)
  const inner = idleIcon ? (
    <>
      <span className={styles.besideIcon}>{content}</span>
      <DataGridEditorIcon icon={idleIcon} onClick={() => cell.startEditing()} />
    </>
  ) : (
    content
  )

  return (
    <div
      {...cellProps}
      className={mergeClasses(
        styles.cell,
        focusInRange && styles.focusInRange,
        focusOnRow && styles.focusOnRow,
        align === "end" && styles.end,
        wraps && styles.wraps,
        (pinned || stickyLabelStyle) && rowStyles.pinnedCell,
        cellProps["data-striped"] && rowStyles.stripedCell,
        stickyLabelStyle && styles.spansRows,
        findMatch && styles.found,
        findMatch === "active" && styles.foundActive,
        invalid && styles.invalid,
        saveFailed && !editing && styles.saveFailed,
        editing &&
          (editingAside ? !invalid && styles.editingAside : styles.editing),
        formulaFailed && styles.failed,
        dragged && styles.dragging,
        cellEdgeClass,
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
