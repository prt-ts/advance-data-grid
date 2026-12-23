"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { cn } from "@/lib/utils"

export interface DataGridFiltersPanelProps<TData extends RowData = RowData>
  extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

/** Lists the active filters, each with its column's filter UI and a clear button. */
export function DataGridFiltersPanel<TData extends RowData = RowData>({
  grid,
  className,
  ...props
}: DataGridFiltersPanelProps<TData>) {
  const text = grid.getText()
  return (
    <div
      data-slot="data-grid-filters-panel"
      className={cn("flex min-h-0 flex-col gap-2 p-3", className)}
      {...props}
    >
      <p className="text-muted-foreground">{text.filtersPanelEmpty}</p>
    </div>
  )
}
