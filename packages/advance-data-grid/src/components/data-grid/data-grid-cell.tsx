"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridCell } from "@/headless/features"
import { DataGridCellEditor } from "@/components/data-grid/data-grid-cell-editor"
import { DataGridEditorIcon } from "@/components/data-grid/data-grid-editor-icon"
import { getIdleEditorIcon } from "@/shared/resolve-cell-editor"
import { resolveCellEditor } from "@/components/data-grid/data-grid-cell-editors"
import { getToggleCellEditor } from "@/components/data-grid/data-grid-cell-editors"
import { CellRangeOutline } from "@/components/data-grid/data-grid-cell-range"
import {
  cellEdgeClass,
  stripeClass,
} from "@/components/data-grid/data-grid-classes"
import {
  FillHandle,
  FillPreviewOutline,
} from "@/components/data-grid/data-grid-fill-handle"
import { DataGridRowExpander } from "@/components/data-grid/data-grid-row-expander"
import { renderCellContent, type CellContentParts } from "@/shared/cell-content"
import { ToggleCellEditor } from "@/shared/toggle-cell-editor"
import { useDataGridCell } from "@/shared/use-data-grid-cell"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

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
  groupCount: (count) => (
    <span
      data-slot="data-grid-group-count"
      className="text-muted-foreground tabular-nums"
    >
      {count}
    </span>
  ),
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
  const toggle = toggles ? getToggleCellEditor(cell) : undefined
  const content = editing
    ? defaultCellContent(cell, <DataGridCellEditor cell={cell} />)
    : children !== undefined
      ? children
      : toggle
        ? defaultCellContent(
            cell,
            <ToggleCellEditor cell={cell} editor={toggle} />
          )
        : defaultCellContent(cell)

  const idleIcon = editing
    ? undefined
    : getIdleEditorIcon(cell, resolveCellEditor)
  const inner = idleIcon ? (
    <>
      <span className={cn("min-w-0 flex-1", !wraps && "truncate")}>
        {content}
      </span>
      <DataGridEditorIcon icon={idleIcon} onClick={() => cell.startEditing()} />
    </>
  ) : (
    content
  )

  return (
    <div
      {...cellProps}
      className={cn(
        "flex items-center overflow-hidden",
        focusOnRow
          ? "focus:outline-none"
          : focusInRange
            ? "focus:outline-1 focus:-outline-offset-1 focus:outline-primary/80"
            : "focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        invalid &&
          "outline-2 -outline-offset-2 outline-destructive focus:outline-destructive",
        editing &&
          (editingAside
            ? !invalid &&
              "outline-1 -outline-offset-1 outline-muted-foreground/40"
            : "outline-2 -outline-offset-2 outline-primary"),
        formulaFailed && "text-destructive",
        saveFailed &&
          !editing &&
          "outline-1 -outline-offset-1 outline-destructive",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))] group-data-selected/row:bg-[color-mix(in_oklab,var(--color-primary)_9%,var(--color-background))]",
        pinned &&
          "group-data-striped/row:bg-[linear-gradient(var(--data-grid-stripe),var(--data-grid-stripe))]",
        stripeClass,
        stickyLabelStyle && "items-start border-b border-border bg-background",
        "data-[find-match=active]:bg-(--data-grid-find-active) data-[find-match=match]:bg-(--data-grid-find-match)",
        dragged && "opacity-50",
        cellEdgeClass,
        className
      )}
      {...props}
    >
      {dirty ? (
        <span
          aria-hidden
          data-slot="data-grid-dirty-mark"
          className="pointer-events-none absolute inset-x-[0_auto] top-0 size-2 bg-(--data-grid-dirty) [clip-path:polygon(0_0,100%_0,0_100%)] rtl:[clip-path:polygon(0_0,100%_0,100%_100%)]"
        />
      ) : null}
      {invalid || validating ? (
        <span
          aria-hidden
          data-slot="data-grid-validation-mark"
          className={cn(
            "pointer-events-none absolute inset-x-[auto_0] top-0 size-2",
            validating
              ? "m-0.5 animate-spin rounded-full border border-muted-foreground border-t-transparent"
              : "bg-destructive [clip-path:polygon(0_0,100%_0,100%_100%)] rtl:[clip-path:polygon(0_0,100%_0,0_100%)]"
          )}
        />
      ) : null}
      {range ? (
        <CellRangeOutline edges={range} rtl={grid.getDirection() === "rtl"} />
      ) : null}
      {fillPreview ? <FillPreviewOutline edges={fillPreview} /> : null}
      {fillHandle ? <FillHandle grid={grid} /> : null}
      {stickyLabelStyle ? (
        <div
          data-slot="data-grid-cell-content"
          className="flex items-center"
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
