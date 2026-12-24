"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo } from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  DataGridOptions,
  DataGridState,
} from "@/headless/features"
import { useDataGrid as useHeadlessDataGrid } from "@/headless/use-data-grid"

function withoutMissingParts<TData extends RowData>(
  columns: readonly DataGridColumnDef<TData>[]
): DataGridColumnDef<TData>[] {
  return columns.map((column) => ({
    ...column,
    editable: false,
    columnMenuTrigger: "none" as const,
    ...("columns" in column && column.columns
      ? {
          columns: withoutMissingParts(
            column.columns as DataGridColumnDef<TData>[]
          ),
        }
      : {}),
  })) as DataGridColumnDef<TData>[]
}

/** The shared `useDataGrid`, with the features the Fluent preview can't draw yet turned off. */
export function useDataGrid<TData extends RowData, TSelected = DataGridState>(
  options: DataGridOptions<TData>,
  selector?: (state: DataGridState) => TSelected
): DataGridInstance<TData, TSelected> {
  const columns = useMemo(
    () => withoutMissingParts(options.columns),
    [options.columns]
  )
  return useHeadlessDataGrid(
    { ...options, columns, enableFilterRow: false, renderDetailRow: undefined },
    selector
  )
}
