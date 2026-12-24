"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo } from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  DataGridOptions,
  DataGridState,
} from "@/headless/features"
import { builtInCellEditors } from "@/fluent/data-grid-cell-editors"
import { useDataGrid as useHeadlessDataGrid } from "@/headless/use-data-grid"

type NamedEditors<TData extends RowData> = DataGridOptions<TData>["cellEditors"]

// only the editors that exist in Fluent UI, and custom ones
function hasEditor<TData extends RowData>(
  { cellEditor }: DataGridColumnDef<TData>,
  named: NamedEditors<TData>
) {
  const editor =
    typeof cellEditor === "string"
      ? (named?.[cellEditor] ??
        (Object.hasOwn(builtInCellEditors, cellEditor)
          ? builtInCellEditors[cellEditor]
          : undefined))
      : cellEditor
  return editor?.component !== undefined && !editor.toggle
}

function withoutMissingParts<TData extends RowData>(
  columns: readonly DataGridColumnDef<TData>[],
  named: NamedEditors<TData>
): DataGridColumnDef<TData>[] {
  return columns.map((column) => ({
    ...column,
    ...(!hasEditor(column, named) && { editable: false }),
    ...("columns" in column && column.columns
      ? {
          columns: withoutMissingParts(
            column.columns as DataGridColumnDef<TData>[],
            named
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
    () => withoutMissingParts(options.columns, options.cellEditors),
    [options.columns, options.cellEditors]
  )
  return useHeadlessDataGrid(
    { ...options, columns, enableFilterRow: false, renderDetailRow: undefined },
    selector
  )
}
