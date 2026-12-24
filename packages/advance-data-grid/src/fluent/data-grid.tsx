"use client"

import type { RowData } from "@tanstack/react-table"

import type { DataGridOptions } from "@/headless/features"
import { DataGridBody } from "@/fluent/data-grid-body"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"
import { useDataGrid } from "@/fluent/use-data-grid"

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
  const grid = useDataGrid(options)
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
