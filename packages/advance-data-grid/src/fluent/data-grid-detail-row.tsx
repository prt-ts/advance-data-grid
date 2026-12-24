"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"

import {
  useDetailRow,
  type DataGridDetailRowProps,
} from "@/shared/use-detail-row"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridDetailRowProps } from "@/shared/use-detail-row"

const useStyles = makeStyles({
  row: {
    boxSizing: "border-box",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    color: tokens.colorNeutralForeground1,
  },
  cell: { padding: tokens.spacingHorizontalM },
})

/** The open Detail Row under `row`: one cell across the visible width; `children` replace `renderDetailRow`. */
export const DataGridDetailRow = forwardRef(function DataGridDetailRow<
  TData extends RowData = RowData,
>({
  row,
  className,
  style,
  children,
  ...props
}: DataGridDetailRowProps<TData>) {
  const styles = useStyles()
  const { rowProps, cellProps, content } = useDetailRow(row, children, style)
  return (
    <div
      {...rowProps}
      className={mergeClasses(styles.row, className)}
      {...props}
    >
      <div {...cellProps} className={styles.cell}>
        {content}
      </div>
    </div>
  )
})
