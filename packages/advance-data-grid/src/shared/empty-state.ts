import type { RowData } from "@tanstack/react-table"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridText } from "@/headless/grid-text"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"

export interface DataGridEmptyStateContext<TData extends RowData = RowData> {
  reason: DataGridEmptyReason
  grid: DataGridInstance<TData, unknown>
  clearFilters: () => void
}

export function emptyMessage(
  grid: { getText: () => DataGridText },
  reason: DataGridEmptyReason
) {
  const text = grid.getText()
  return reason === "no-matches" ? text.noMatchingRows : text.noRows
}
