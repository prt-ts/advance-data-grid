"use client"

import type { RowData } from "@tanstack/react-table"

import {
  useDetailRow,
  type DataGridDetailRowProps,
} from "@/shared/use-detail-row"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridDetailRowProps } from "@/shared/use-detail-row"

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
  const { rowProps, cellProps, content } = useDetailRow(row, children, style)
  return (
    <div
      {...rowProps}
      className={cn("border-b border-border bg-muted/30", className)}
      {...props}
    >
      <div {...cellProps} className="p-3">
        {content}
      </div>
    </div>
  )
})
