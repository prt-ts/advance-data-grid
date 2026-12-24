"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import {
  ChevronDown16Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
} from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridRow } from "@/headless/features"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRowExpanderProps<
  TData extends RowData = RowData,
> extends ComponentProps<"span"> {
  row: GridRow<TData>
  /** Indent per tree level, in pixels. */
  indent?: number
}

const useStyles = makeStyles({
  expander: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  toggle: { flexShrink: 0, width: "24px", minWidth: "24px", height: "24px" },
  content: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
})

/** Indents content by the row's depth and toggles the row's expanded state. */
export const DataGridRowExpander = forwardRef(function DataGridRowExpander<
  TData extends RowData = RowData,
>({
  row,
  indent = 20,
  className,
  style,
  children,
  ...props
}: DataGridRowExpanderProps<TData>) {
  const styles = useStyles()
  const expanded = row.getIsExpanded()
  const text = row.table.getText()
  const Collapsed =
    row.table.getDirection() === "rtl"
      ? ChevronLeft16Regular
      : ChevronRight16Regular
  return (
    <span
      data-slot="data-grid-row-expander"
      className={mergeClasses(styles.expander, className)}
      style={{ paddingInlineStart: row.depth * indent, ...style }}
      {...props}
    >
      {row.getCanExpand() ? (
        <Button
          appearance="subtle"
          size="small"
          tabIndex={-1}
          aria-label={expanded ? text.collapseRow : text.expandRow}
          data-expanded={expanded || undefined}
          className={styles.toggle}
          icon={expanded ? <ChevronDown16Regular /> : <Collapsed />}
          onClick={row.getToggleExpandedHandler()}
        />
      ) : (
        <span aria-hidden className={styles.toggle} />
      )}
      <span className={styles.content}>{children}</span>
    </span>
  )
})
