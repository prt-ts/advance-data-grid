"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo } from "react"

import type { DataGridOptions } from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import {
  DataGridBody,
  type DataGridBodyProps,
} from "@/components/data-grid/data-grid-body"
import { DataGridHeader } from "@/components/data-grid/data-grid-header"
import { DataGridQuickSearch } from "@/components/data-grid/data-grid-quick-search"
import {
  createRowSelectionColumn,
  rowSelectionColumnId,
} from "@/components/data-grid/data-grid-row-selection"
import {
  DataGridRoot,
  type DataGridRootProps,
} from "@/components/data-grid/data-grid-root"

export type DataGridProps<TData extends RowData> = DataGridOptions<TData> &
  Pick<
    DataGridRootProps<TData>,
    | "aria-label"
    | "aria-labelledby"
    | "className"
    | "style"
    | "rowHeight"
    | "estimatedRowHeight"
    | "headerHeight"
  > &
  Pick<DataGridBodyProps<TData>, "emptyState"> & {
    /** Shows a quick search box above the grid. */
    quickSearch?: boolean
  }

export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  estimatedRowHeight,
  headerHeight,
  emptyState,
  quickSearch,
  ...options
}: DataGridProps<TData>) {
  const { columns, enableRowSelection } = options
  const withSelection = useMemo(
    () =>
      enableRowSelection &&
      !columns.some((column) => column.id === rowSelectionColumnId)
        ? [createRowSelectionColumn<TData>(), ...columns]
        : columns,
    [columns, enableRowSelection]
  )
  const grid = useDataGrid({ ...options, columns: withSelection })
  const root = (
    <DataGridRoot
      grid={grid}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={className}
      style={style}
      rowHeight={rowHeight}
      estimatedRowHeight={estimatedRowHeight}
      headerHeight={headerHeight}
    >
      <DataGridHeader />
      <DataGridBody<TData> emptyState={emptyState} />
    </DataGridRoot>
  )
  if (!quickSearch) return root
  return (
    <>
      <DataGridQuickSearch grid={grid} className="mb-2" />
      {root}
    </>
  )
}
