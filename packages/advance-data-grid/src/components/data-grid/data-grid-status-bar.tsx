"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import {
  useStatusBar,
  type DataGridStatusBarContext,
  type DataGridStatusBarTemplate,
} from "@/shared/use-status-bar"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridStatusBarContext, DataGridStatusBarTemplate }

export interface DataGridStatusBarProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Replaces the content; default shows `parts.rows`, then `parts.figures`. */
  children?: DataGridStatusBarTemplate<TData>
}

/** The number of rows, and count, sum, average, min and max of the cells in the Cell Ranges. */
export const DataGridStatusBar = forwardRef(function DataGridStatusBar<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  className,
  children,
  ...props
}: DataGridStatusBarProps<TData>) {
  const { context, label, rows, items } = useStatusBar(gridProp)
  const parts = {
    rows: rows ? (
      <span data-slot="data-grid-status-bar-rows" className="me-auto">
        {rows.label}:{" "}
        <span className="font-medium text-foreground tabular-nums">
          {rows.value}
        </span>
      </span>
    ) : null,
    figures: items.length ? (
      <>
        {items.map(([label, value]) => (
          <span key={label} data-slot="data-grid-status-bar-item">
            {label}:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {value}
            </span>
          </span>
        ))}
      </>
    ) : null,
  }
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
      {children ? (
        children({
          ...(context as Omit<DataGridStatusBarContext<TData>, "parts">),
          parts,
        })
      ) : (
        <>
          {parts.rows}
          {parts.figures}
        </>
      )}
    </div>
  )
})
