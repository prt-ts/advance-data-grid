"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useStatusBar } from "@/shared/use-status-bar"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  bar: {
    display: "flex",
    flexWrap: "wrap",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "flex-end",
    columnGap: tokens.spacingHorizontalL,
    boxSizing: "border-box",
    minHeight: "36px",
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground3,
  },
  rows: { marginInlineEnd: "auto" },
  value: {
    fontWeight: tokens.fontWeightSemibold,
    fontVariantNumeric: "tabular-nums",
    color: tokens.colorNeutralForeground1,
  },
})

export interface DataGridStatusBarProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** The number of rows, and count, sum, average, min and max of the cells in the Cell Ranges. */
export const DataGridStatusBar = forwardRef(function DataGridStatusBar<
  TData extends RowData = RowData,
>({ grid: gridProp, className, ...props }: DataGridStatusBarProps<TData>) {
  const styles = useStyles()
  const { label, rows, items } = useStatusBar(gridProp)
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="data-grid-status-bar"
      className={mergeClasses(styles.bar, className)}
      {...props}
    >
      {rows ? (
        <span data-slot="data-grid-status-bar-rows" className={styles.rows}>
          {rows.label}: <span className={styles.value}>{rows.value}</span>
        </span>
      ) : null}
      {items.map(([label, value]) => (
        <span key={label} data-slot="data-grid-status-bar-item">
          {label}: <span className={styles.value}>{value}</span>
        </span>
      ))}
    </div>
  )
})
