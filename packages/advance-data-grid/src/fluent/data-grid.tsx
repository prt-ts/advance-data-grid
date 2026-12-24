"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo } from "react"

import type { DataGridColumnDef, DataGridOptions } from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import { DataGridBody } from "@/fluent/data-grid-body"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"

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
    | "animate"
  >

// this preview has no Cell Editors or menus yet, so nothing may open one
function readOnly<TData extends RowData>(
  columns: readonly DataGridColumnDef<TData>[]
): DataGridColumnDef<TData>[] {
  return columns.map((column) => ({
    ...column,
    editable: false,
    columnMenuTrigger: "none" as const,
    ...("columns" in column && column.columns
      ? { columns: readOnly(column.columns as DataGridColumnDef<TData>[]) }
      : {}),
  })) as DataGridColumnDef<TData>[]
}

/** The ready-made Fluent Grid. A preview: it shows data, and can't edit or filter it yet. */
export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  estimatedRowHeight,
  headerHeight,
  animate,
  ...options
}: DataGridProps<TData>) {
  const columns = useMemo(() => readOnly(options.columns), [options.columns])
  const grid = useDataGrid({ ...options, columns, enableFilterRow: false })
  return (
    <DataGridRoot
      grid={grid}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={className}
      style={style}
      rowHeight={rowHeight}
      estimatedRowHeight={estimatedRowHeight}
      headerHeight={headerHeight}
      animate={animate}
    >
      <DataGridHeader />
      <DataGridBody />
    </DataGridRoot>
  )
}
