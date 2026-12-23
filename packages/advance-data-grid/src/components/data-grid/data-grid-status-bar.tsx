"use client"

import type { RowData } from "@tanstack/react-table"
import { use, useSyncExternalStore, type ComponentProps } from "react"

import type { CellRangeSummary } from "@/headless/cell-range-feature"
import type { DataGridInstance } from "@/headless/features"
import {
  GridContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { cn } from "@/lib/utils"

export interface DataGridStatusBarProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

function formatFigure(grid: AnyDataGrid, summary: CellRangeSummary) {
  const locale = grid.getLocale()
  const columnDef = summary.column?.columnDef as
    { dataType?: string; formatOptions?: Intl.NumberFormatOptions } | undefined
  if (columnDef) {
    const type = grid.getDataTypeDefinition(columnDef.dataType ?? "number")
    return (value: number) =>
      type.format(value, {
        locale,
        formatOptions: columnDef.formatOptions,
        text: grid.getText(),
      })
  }
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  return (value: number) => number.format(value)
}

/** Count, sum, average, min and max of the cells in the Cell Ranges. */
export function DataGridStatusBar<TData extends RowData = RowData>({
  grid: gridProp,
  className,
  ...props
}: DataGridStatusBarProps<TData>) {
  const contextGrid = use(GridContext)
  const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
  if (!grid) {
    throw new Error(
      "DataGridStatusBar needs a grid prop outside <DataGridRoot>."
    )
  }
  const selection = grid.atoms.cellSelection
  useSyncExternalStore(
    (listener) => {
      const subscription = selection.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => selection.get(),
    () => selection.get()
  )
  const summary = grid.getCellRangeSummary()
  const text = grid.getText()
  const items: [string, string][] = []
  if (summary) {
    items.push([
      text.statusBarCount,
      new Intl.NumberFormat(grid.getLocale()).format(summary.count),
    ])
    if (summary.numericCount) {
      const format = formatFigure(grid, summary)
      items.push(
        [text.statusBarSum, format(summary.sum)],
        [text.statusBarAverage, format(summary.average)],
        [text.statusBarMin, format(summary.min)],
        [text.statusBarMax, format(summary.max)]
      )
    }
  }
  return (
    <div
      role="group"
      aria-label={text.statusBarLabel}
      data-slot="data-grid-status-bar"
      className={cn(
        "flex min-h-8 flex-wrap items-center justify-end gap-x-4 px-3 py-1 text-xs text-muted-foreground",
        className
      )}
      {...props}
    >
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
}
