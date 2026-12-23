import type { RowData } from "@tanstack/react-table"

import type { DataGridInstance, GridRow } from "@/headless/features"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import type { DataGridServerRowState } from "@/headless/server-row-model-feature"

/** What laying out and counting rows needs from a Row Model, whichever kind it is. */
export interface GridRowModel<TData extends RowData = RowData> {
  /** The centre rows to lay out; rows not loaded yet are holes. */
  getRows: () => GridRow<TData>[]
  getRowState: (index: number) => DataGridServerRowState
  /** The rows `[start, end)` that load, and fail, together with the row at `index`. */
  getBlockRange: (index: number) => [number, number]
  /** Asks for the rows `[start, end)` that aren't loaded. */
  loadRows: (start: number, end: number) => void
  /** Whether `getRows` has its final length. */
  getIsRowCountKnown: () => boolean
  /** Rows after and before filtering; undefined when not known. */
  getRowCounts: () => { shown: number; total: number } | undefined
  /** Why there are no rows; `null` when there are some, or they are still loading. */
  getEmptyReason: () => DataGridEmptyReason | null
}

const clientRowModel = <TData extends RowData>(
  grid: DataGridInstance<TData, unknown>
): GridRowModel<TData> => ({
  getRows: () => grid.getCenterRows(),
  getRowState: () => "loaded",
  getBlockRange: (index) => [index, index + 1],
  loadRows: () => {},
  getIsRowCountKnown: () => true,
  getRowCounts: () => ({
    shown: grid.getFilteredRowModel().flatRows.length,
    total: grid.getCoreRowModel().flatRows.length,
  }),
  getEmptyReason: () => {
    if (grid.getRowModel().rows.length > 0) return null
    return grid.getCoreRowModel().rows.length > 0 ? "no-matches" : "no-rows"
  },
})

const serverRowModel = <TData extends RowData>(
  grid: DataGridInstance<TData, unknown>
): GridRowModel<TData> => ({
  getRows: () => grid.getServerRows(),
  getRowState: (index) => grid.getServerRowState(index),
  getBlockRange: (index) => grid.getServerBlockRange(index),
  loadRows: (start, end) => grid.loadServerRows(start, end),
  getIsRowCountKnown: () => grid.getServerTotalRowCount() !== undefined,
  getRowCounts: () => {
    // a page's or a group level's total isn't the number of rows
    if (grid.getIsServerPaging() || grid.getIsRowGrouping()) return undefined
    const total = grid.getServerTotalRowCount()
    return total === undefined ? undefined : { shown: total, total }
  },
  getEmptyReason: () => grid.getServerEmptyReason(),
})

export function getGridRowModel<TData extends RowData>(
  grid: DataGridInstance<TData, unknown>
): GridRowModel<TData> {
  // optional call: a consumer's `features` may leave the Server Row Model out
  return (grid.getIsServerRowModel as (() => boolean) | undefined)?.()
    ? serverRowModel(grid)
    : clientRowModel(grid)
}
