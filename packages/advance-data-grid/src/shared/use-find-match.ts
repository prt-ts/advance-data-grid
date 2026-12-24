import type { RowData } from "@tanstack/react-table"
import { useSyncExternalStore } from "react"

import type { GridCell } from "@/headless/features"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { sharedSubscribe } from "@/lib/shared-subscribe"

// Re-renders a cell only when its own find highlight changes.
export function useFindMatch<TData extends RowData>(cell: GridCell<TData>) {
  const grid = cell.table as unknown as AnyDataGrid
  const subscribe = sharedSubscribe(grid.atoms, "find", "cellSelection")
  const snapshot = () => cell.getFindMatch()
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
