"use client"

import type { RowData } from "@tanstack/react-table"
import { useSyncExternalStore, type ReactNode } from "react"

import type { CellRangeSummary } from "@/headless/cell-range-feature"
import type { DataGridInstance } from "@/headless/features"
import { getGridRowModel } from "@/headless/grid-row-model"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { useGridProp } from "@/shared/use-grid-prop"

export interface DataGridStatusBarContext<TData extends RowData = RowData> {
  grid: DataGridInstance<TData, unknown>
  /** Rows left by the filters, and all rows; undefined while a Data Source hasn't said how many there are. */
  rows: { shown: number; total: number } | undefined
  /** Figures of the selected cells; undefined when fewer than two are selected. */
  summary: CellRangeSummary | undefined
  /** The built-in pieces, to place where you want them. */
  parts: { rows: ReactNode; figures: ReactNode }
}

/** Draws the status bar's content. */
export type DataGridStatusBarTemplate<TData extends RowData = RowData> = (
  context: DataGridStatusBarContext<TData>
) => ReactNode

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

/** The status bar's row count, and the figures of the selected cells. */
export function useStatusBar(gridProp: unknown) {
  const grid = useGridProp(gridProp, "DataGridStatusBar")
  const selection = grid.atoms.cellSelection
  useSyncExternalStore(
    (listener) => {
      const subscription = selection.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => selection.get(),
    () => selection.get()
  )
  useSyncExternalStore(
    grid.subscribeServerRows,
    grid.getServerRowsVersion,
    grid.getServerRowsVersion
  )
  const summary = grid.getCellRangeSummary()
  const counts = getGridRowModel(grid).getRowCounts()
  const number = new Intl.NumberFormat(grid.getLocale())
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
  return {
    context: { grid, rows: counts, summary },
    label: text.statusBarLabel,
    rows: counts
      ? {
          label: text.statusBarRows,
          value:
            counts.shown === counts.total
              ? number.format(counts.total)
              : text.statusBarFilteredRows({
                  shown: number.format(counts.shown),
                  total: number.format(counts.total),
                }),
        }
      : undefined,
    items,
  }
}
