"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useStatusBar } from "@/shared/use-status-bar"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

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
  const { label, rows, items } = useStatusBar(gridProp)
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="data-grid-status-bar"
      className={cn(
        "flex min-h-9 flex-none flex-wrap items-center justify-end gap-x-4 px-3 py-1 text-xs text-muted-foreground",
        className
      )}
      {...props}
    >
      {rows ? (
        <span data-slot="data-grid-status-bar-rows" className="me-auto">
          {rows.label}:{" "}
          <span className="font-medium text-foreground tabular-nums">
            {rows.value}
          </span>
        </span>
      ) : null}
      {items.map(([label, value]) => (
        <span key={label} data-slot="data-grid-status-bar-item">
          {label}:{" "}
          <span className="font-medium text-foreground tabular-nums">
            {value}
          </span>
        </span>
      ))}
    </div>
  )
})
