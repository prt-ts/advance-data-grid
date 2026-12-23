"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo, type ReactNode } from "react"

import type { DataGridColumnDef, DataGridOptions } from "@/headless/features"
import { useDataGrid } from "@/headless/use-data-grid"
import {
  DataGridBody,
  type DataGridBodyProps,
} from "@/components/data-grid/data-grid-body"
import {
  DataGridExportMenu,
  type DataGridExcelExport,
  type DataGridExportMenuProps,
} from "@/components/data-grid/data-grid-export-menu"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/components/data-grid/data-grid-column-menu"
import { DataGridGroupPanel } from "@/components/data-grid/data-grid-group-panel"
import { DataGridHeader } from "@/components/data-grid/data-grid-header"
import { DataGridQuickSearch } from "@/components/data-grid/data-grid-quick-search"
import { DataGridStatusBar } from "@/components/data-grid/data-grid-status-bar"
import { DataGridDraftActions } from "@/components/data-grid/data-grid-draft-actions"
import { DataGridRowEditActions } from "@/components/data-grid/data-grid-row-edit-actions"
import {
  createRowDragColumn,
  rowDragColumnId,
} from "@/components/data-grid/data-grid-row-drag"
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
      | boolean
      | Omit<
          DataGridExportMenuProps<TData>,
          "grid" | "children" | "csv" | "excel"
        >
    /** Adds Excel downloads to the export menu, e.g. `downloadExcel` from the `/excel` entry. */
    excelExport?: DataGridExcelExport<TData>
    /** Shows a quick search box above the grid. */
    quickSearch?: boolean
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
    /** Shows the Group Panel above the grid. */
    groupPanel?: boolean
    /** Shows count, sum, average, min and max of the selected cells below the grid. */
    statusBar?: boolean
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
  excelExport,
  quickSearch,
  columnMenu,
  groupPanel,
  statusBar,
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
      toolbar={groupPanel ? <DataGridGroupPanel /> : undefined}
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
  const draftActions = options.commitMode === "batch"
  const rowEditActions = options.editMode === "row"
  const toolbar = draftActions || rowEditActions
  if (!csvExport && !excelExport && !quickSearch && !statusBar && !toolbar)
    return root
  return (
    <>
      {csvExport || excelExport || quickSearch || toolbar ? (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {quickSearch ? <DataGridQuickSearch grid={grid} /> : null}
          {rowEditActions ? <DataGridRowEditActions grid={grid} /> : null}
          {draftActions ? <DataGridDraftActions grid={grid} /> : null}
          {csvExport || excelExport ? (
            <DataGridExportMenu
              grid={grid}
              {...(typeof csvExport === "object" ? csvExport : {})}
              csv={!!csvExport}
              excel={excelExport}
            />
          ) : null}
        </div>
      ) : null}
      {root}
      {statusBar ? <DataGridStatusBar grid={grid} /> : null}
    </>
  )
}
