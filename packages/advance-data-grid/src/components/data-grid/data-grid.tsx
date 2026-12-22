"use client"

import type { RowData } from "@tanstack/react-table"

import type { DataGridOptions } from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import { DataGridBody } from "@/components/data-grid/data-grid-body"
import { DataGridGroupPanel } from "@/components/data-grid/data-grid-group-panel"
import { DataGridHeader } from "@/components/data-grid/data-grid-header"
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
    | "headerHeight"
  > & {
    /** Shows the Group Panel above the grid. */
    groupPanel?: boolean
  }

export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  headerHeight,
  groupPanel,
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
      headerHeight={headerHeight}
      toolbar={groupPanel ? <DataGridGroupPanel /> : undefined}
    >
      <DataGridHeader />
      <DataGridBody />
    </DataGridRoot>
  )
}
