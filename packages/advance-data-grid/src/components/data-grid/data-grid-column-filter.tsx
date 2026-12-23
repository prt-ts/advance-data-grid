"use client"

import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"
import { DataGridConditionFilter } from "@/components/data-grid/data-grid-condition-filter"

export interface DataGridColumnFilterProps<TData extends RowData = RowData> {
  column: GridColumn<TData>
}

/** The filter UI a column declares (`filterUI`), or the Condition Filter. */
export function DataGridColumnFilter<TData extends RowData = RowData>({
  column,
}: DataGridColumnFilterProps<TData>) {
  const filterUI = column.columnDef.filterUI
  if (filterUI) return <>{filterUI({ column })}</>
  return <DataGridConditionFilter column={column} />
}
