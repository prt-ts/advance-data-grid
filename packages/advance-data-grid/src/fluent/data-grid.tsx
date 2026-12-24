"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo, type ReactNode } from "react"

import type { DataGridOptions } from "@/headless/features"
import { DataGridBody, type DataGridBodyProps } from "@/fluent/data-grid-body"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/fluent/data-grid-column-menu"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"
import { createRowSelectionColumn } from "@/fluent/data-grid-row-selection"
import { useDataGrid } from "@/fluent/use-data-grid"
import { rowSelectionColumnId } from "@/shared/control-columns"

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
    | "striped"
  > &
  Pick<DataGridBodyProps<TData>, "emptyState"> & {
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
  }

/** The ready-made Fluent Grid. A preview: not every feature of the shadcn Grid is here yet. */
export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  estimatedRowHeight,
  headerHeight,
  animate,
  striped,
  emptyState,
  columnMenu,
  ...options
}: DataGridProps<TData>) {
  const { columns, enableRowSelection } = options
  const gridColumns = useMemo(
    () =>
      enableRowSelection &&
      !columns.some((column) => column.id === rowSelectionColumnId)
        ? [createRowSelectionColumn<TData>(), ...columns]
        : columns,
    [columns, enableRowSelection]
  )
  const grid = useDataGrid({ ...options, columns: gridColumns })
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
      striped={striped}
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
}
