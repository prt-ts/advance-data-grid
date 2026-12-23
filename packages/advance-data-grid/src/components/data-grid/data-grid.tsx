"use client"

import type { RowData } from "@tanstack/react-table"
import { useMemo, type ReactNode } from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  DataGridOptions,
} from "@/headless/features"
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
import {
  DataGridCellMenu,
  type DataGridCellMenuContext,
} from "@/components/data-grid/data-grid-cell-menu"
import { DataGridGroupPanel } from "@/components/data-grid/data-grid-group-panel"
import { DataGridHeader } from "@/components/data-grid/data-grid-header"
import { DataGridQuickSearch } from "@/components/data-grid/data-grid-quick-search"
import { DataGridStatusBar } from "@/components/data-grid/data-grid-status-bar"
import { DataGridPagination } from "@/components/data-grid/data-grid-pagination"
import {
  DataGridSidePanel,
  type DataGridSidePanelProps,
} from "@/components/data-grid/data-grid-side-panel"
import { DataGridAdvancedFilterButton } from "@/components/data-grid/data-grid-advanced-filter"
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
    | "animate"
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
    /** Shows an Advanced Filter button above the grid. */
    advancedFilter?: boolean
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
    /** Replaces the cell menu's content. */
    cellMenu?: (context: DataGridCellMenuContext<TData>) => ReactNode
    /** Shows the Group Panel above the grid. */
    groupPanel?: boolean
    /** Shows count, sum, average, min and max of the selected cells below the grid. */
    statusBar?: boolean
    /** Shows the side panel beside the grid; an object sets its panels and open state. */
    sidePanel?: boolean | Omit<DataGridSidePanelProps<TData>, "grid">
    /** Rows-per-page choices of the page controls shown with `serverPaging`. */
    pageSizeOptions?: number[]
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
  animate,
  emptyState,
  csvExport,
  excelExport,
  quickSearch,
  advancedFilter,
  columnMenu,
  cellMenu,
  groupPanel,
  statusBar,
  sidePanel,
  pageSizeOptions,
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
  const { cellMenuItems } = options
  const cellMenuWithExcel = useMemo<typeof cellMenuItems>(() => {
    if (!excelExport) return cellMenuItems
    return (items, context) => {
      const at = items.findIndex((item) => item.id === "exportCsv")
      const excel = {
        id: "exportExcel",
        label: context.table.getText().excelExportHeading,
        group: "export",
        onSelect: () =>
          excelExport(context.table as DataGridInstance<TData>, {
            rows: "visible",
          }),
      }
      const withExcel = [...items]
      withExcel.splice(at < 0 ? items.length : at + 1, 0, excel)
      return cellMenuItems?.(withExcel, context) ?? withExcel
    }
  }, [cellMenuItems, excelExport])
  const grid = useDataGrid({
    ...options,
    columns: gridColumns,
    cellMenuItems: cellMenuWithExcel,
  })
  const gridRoot = (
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
      animate={animate}
      toolbar={groupPanel ? <DataGridGroupPanel /> : undefined}
    >
      <DataGridHeader
        columnMenu={
          columnMenu ? (
            <DataGridColumnMenu<TData>>{columnMenu}</DataGridColumnMenu>
          ) : undefined
        }
      />
      <DataGridBody<TData>
        emptyState={emptyState}
        cellMenu={
          cellMenu ? (
            <DataGridCellMenu<TData>>{cellMenu}</DataGridCellMenu>
          ) : undefined
        }
      />
    </DataGridRoot>
  )
  const root = sidePanel ? (
    <div
      data-slot="data-grid-layout"
      className="flex min-h-0 flex-1 gap-2"
      dir={grid.getDirection()}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{gridRoot}</div>
      <DataGridSidePanel<TData>
        grid={grid}
        {...(sidePanel === true ? {} : sidePanel)}
      />
    </div>
  ) : (
    gridRoot
  )
  const paging = grid.getIsServerPaging()
  const draftActions = options.commitMode === "batch"
  const rowEditActions = options.editMode === "row"
  const toolbar = draftActions || rowEditActions
  if (
    !csvExport &&
    !excelExport &&
    !quickSearch &&
    !advancedFilter &&
    !statusBar &&
    !paging &&
    !toolbar
  ) {
    return root
  }
  return (
    <>
      {csvExport || excelExport || quickSearch || advancedFilter || toolbar ? (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {quickSearch ? <DataGridQuickSearch grid={grid} /> : null}
          {advancedFilter ? <DataGridAdvancedFilterButton grid={grid} /> : null}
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
      {paging ? (
        <DataGridPagination grid={grid} pageSizeOptions={pageSizeOptions} />
      ) : null}
    </>
  )
}
