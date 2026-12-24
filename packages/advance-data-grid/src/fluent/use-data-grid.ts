"use client"

import type { RowData } from "@tanstack/react-table"

import type {
  DataGridInstance,
  DataGridOptions,
  DataGridState,
} from "@/headless/features"
import { useDataGrid as useHeadlessDataGrid } from "@/headless/use-data-grid"

/** The shared `useDataGrid`, with the features the Fluent preview can't draw yet turned off. */
export function useDataGrid<TData extends RowData, TSelected = DataGridState>(
  options: DataGridOptions<TData>,
  selector?: (state: DataGridState) => TSelected
): DataGridInstance<TData, TSelected> {
  return useHeadlessDataGrid(
    { ...options, enableFilterRow: false, renderDetailRow: undefined },
    selector
  )
}
