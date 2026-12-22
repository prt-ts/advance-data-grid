"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo, type ReactNode } from "react"

import type { DataGridOptions } from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import {
  DataGridBody,
  type DataGridBodyProps,
} from "@/components/data-grid/data-grid-body"
import {
  DataGridCsvExportMenu,
  type DataGridCsvExportMenuProps,
} from "@/components/data-grid/data-grid-csv-export-menu"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/components/data-grid/data-grid-column-menu"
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
    | "estimatedDetailRowHeight"
    | "headerHeight"
  > &
  Pick<DataGridBodyProps<TData>, "emptyState"> & {
    /** Shows a CSV export menu above the grid; an object sets its export options. */
    csvExport?:
      boolean | Omit<DataGridCsvExportMenuProps<TData>, "grid" | "children">
    /** Shows a quick search box above the grid. */
    quickSearch?: boolean
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
  }

export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  estimatedRowHeight,
  estimatedDetailRowHeight,
  headerHeight,
  emptyState,
  csvExport,
  quickSearch,
  columnMenu,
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
      estimatedDetailRowHeight={estimatedDetailRowHeight}
      headerHeight={headerHeight}
    >
      <DataGridHeader
        columnMenu={
          columnMenu ? (
            <DataGridColumnMenu<TData>>{columnMenu}</DataGridColumnMenu>
          ) : undefined
        }
      />
      <DataGridBody<TData> emptyState={emptyState} />
    </DataGridRoot>
  )
  if (!csvExport && !quickSearch) return root
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {quickSearch ? <DataGridQuickSearch grid={grid} /> : null}
        {csvExport ? (
          <DataGridCsvExportMenu
            grid={grid}
            {...(csvExport === true ? {} : csvExport)}
          />
        ) : null}
      </div>
      {root}
    </>
  )
}
