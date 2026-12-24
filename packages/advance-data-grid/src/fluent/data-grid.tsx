"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo, type ReactNode } from "react"

import type { DataGridColumnDef, DataGridOptions } from "@/headless/features"
import { DataGridBody, type DataGridBodyProps } from "@/fluent/data-grid-body"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/fluent/data-grid-column-menu"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridGroupPanel } from "@/fluent/data-grid-group-panel"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"
import { createRowSelectionColumn } from "@/fluent/data-grid-row-selection"
import { createRowDragColumn } from "@/fluent/data-grid-row-drag"
import { useDataGrid } from "@/fluent/use-data-grid"
import { rowDragColumnId, rowSelectionColumnId } from "@/shared/control-columns"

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
    | "animate"
    | "striped"
  > &
  Pick<DataGridBodyProps<TData>, "emptyState"> & {
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
    /** Shows the Group Panel above the grid. */
    groupPanel?: boolean
  }

/** The ready-made Fluent Grid. A preview: not every feature of the shadcn Grid is here yet. */
export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  estimatedRowHeight,
  estimatedDetailRowHeight,
  headerHeight,
  animate,
  striped,
  emptyState,
  columnMenu,
  groupPanel,
  ...options
}: DataGridProps<TData>) {
  const { columns, enableRowSelection, enableRowDragging } = options
  const gridColumns = useMemo(() => {
    const has = (id: string) => columns.some((column) => column.id === id)
    const added: DataGridColumnDef<TData>[] = []
    if (enableRowDragging && !has(rowDragColumnId)) {
      added.push(createRowDragColumn<TData>())
    }
    if (enableRowSelection && !has(rowSelectionColumnId)) {
      added.push(createRowSelectionColumn<TData>())
    }
    return added.length ? [...added, ...columns] : columns
  }, [columns, enableRowSelection, enableRowDragging])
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
      estimatedDetailRowHeight={estimatedDetailRowHeight}
      headerHeight={headerHeight}
      toolbar={groupPanel ? <DataGridGroupPanel /> : undefined}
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
