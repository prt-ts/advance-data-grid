"use client"

import type { CellSelectionState, RowData } from "@tanstack/react-table"
import {
  useImperativeHandle,
  useMemo,
  useState,
  type CSSProperties,
  type ComponentType,
  type ReactNode,
  type Ref,
} from "react"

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
import {
  DataGridFrame,
  framedGridClass,
} from "@/components/data-grid/data-grid-frame"
import { DataGridGroupPanel } from "@/components/data-grid/data-grid-group-panel"
import { DataGridHeader } from "@/components/data-grid/data-grid-header"
import { DataGridQuickSearch } from "@/components/data-grid/data-grid-quick-search"
import { DataGridToolbar } from "@/components/data-grid/data-grid-toolbar"
import {
  DataGridStatusBar,
  type DataGridStatusBarTemplate,
} from "@/components/data-grid/data-grid-status-bar"
import {
  DataGridPagination,
  type DataGridPaginationTemplate,
} from "@/components/data-grid/data-grid-pagination"
import {
  DataGridSidePanel,
  type DataGridSidePanelProps,
} from "@/components/data-grid/data-grid-side-panel"
import { DataGridAdvancedFilterButton } from "@/components/data-grid/data-grid-advanced-filter"
import { DataGridHistoryActions } from "@/components/data-grid/data-grid-history-actions"
import { DataGridDraftActions } from "@/components/data-grid/data-grid-draft-actions"
import { DataGridRowEditActions } from "@/components/data-grid/data-grid-row-edit-actions"
import { createRowDragColumn } from "@/components/data-grid/data-grid-row-drag"
import { createRowSelectionColumn } from "@/components/data-grid/data-grid-row-selection"
import {
  DataGridRoot,
  type DataGridRootProps,
} from "@/components/data-grid/data-grid-root"
import { Button } from "@/components/ui/button"
import { rowSelectionColumnId, rowDragColumnId } from "@/shared/control-columns"
import { visuallyHidden } from "@/shared/use-filter-row"
import { useWaitingForViews } from "@/shared/use-waiting-for-views"
import { withExcelMenuItem } from "@/shared/excel-menu-item"
import { cn } from "@/lib/utils"

/** A chart of Cell Ranges, e.g. `DataGridChart` from the `/charts` entry. */
export type DataGridChartComponent<TData extends RowData> = ComponentType<{
  grid: DataGridInstance<TData, unknown>
  cellSelection: CellSelectionState
  style?: CSSProperties
}>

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
    /** Shows Undo and Redo buttons above the grid. */
    undoRedo?: boolean
    /** Shows the Save and Cancel buttons of `editMode="row"` and `commitMode="batch"` above the grid; `false` when your app has its own. Default true. */
    editActions?: boolean
    /** The Grid, to call its methods from outside, e.g. `saveDraft()`. */
    gridRef?: Ref<DataGridInstance<TData, unknown>>
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
    /** Replaces the cell menu's content. */
    cellMenu?: (context: DataGridCellMenuContext<TData>) => ReactNode
    /** Shows the Group Panel above the grid. */
    groupPanel?: boolean
    /** Shows the number of rows, and count, sum, average, min and max of the selected cells, below the grid; a function draws its content. */
    statusBar?: boolean | DataGridStatusBarTemplate<TData>
    /** Shows the side panel beside the grid; an object sets its panels and open state. */
    sidePanel?: boolean | Omit<DataGridSidePanelProps<TData>, "grid">
    /** Rows-per-page choices of the page controls shown with `enablePagination` or `serverPaging`. */
    pageSizeOptions?: number[]
    /** Replaces the content of the page controls. */
    pagination?: DataGridPaginationTemplate<TData>
    /** Adds "Chart range" to the cell menu, e.g. `DataGridChart` from the `/charts` entry; the chart shows below the grid. */
    chart?: DataGridChartComponent<NoInfer<TData>>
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
  striped,
  emptyState,
  csvExport,
  excelExport,
  quickSearch,
  advancedFilter,
  undoRedo,
  editActions = true,
  gridRef,
  columnMenu,
  cellMenu,
  groupPanel,
  statusBar,
  sidePanel,
  pageSizeOptions,
  pagination,
  chart: Chart,
  ...options
}: DataGridProps<TData>) {
  const [chartSelection, setChartSelection] =
    useState<CellSelectionState | null>(null)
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
  const cellMenuWithAddOns = useMemo<typeof cellMenuItems>(() => {
    if (!excelExport && !Chart) return cellMenuItems
    return (items, context) => {
      const { table } = context
      const next = excelExport
        ? withExcelMenuItem(
            items,
            table as DataGridInstance<TData>,
            excelExport
          )
        : [...items]
      if (Chart && table.getHasCellRange()) {
        next.push({
          id: "chartRange",
          label: table.getText().chartRange,
          group: "chart",
          onSelect: () => setChartSelection(table.atoms.cellSelection.get()),
        })
      }
      return cellMenuItems?.(next, context) ?? next
    }
  }, [cellMenuItems, excelExport, Chart])
  const grid = useDataGrid({
    ...options,
    columns: gridColumns,
    cellMenuItems: cellMenuWithAddOns,
  })
  useImperativeHandle(gridRef, () => grid, [grid])
  const { waiting, frameProps, message } = useWaitingForViews(grid)
  const paging = grid.getIsServerPaging() || grid.getIsClientPaging()
  const draftActions = editActions && options.commitMode === "batch"
  const rowEditActions = editActions && options.editMode === "row"
  const controls = Boolean(
    csvExport ||
    excelExport ||
    quickSearch ||
    advancedFilter ||
    undoRedo ||
    draftActions ||
    rowEditActions
  )
  const chartOpen = Chart !== undefined && chartSelection !== null
  const framed =
    controls || groupPanel || sidePanel || statusBar || paging || chartOpen
  const toolbar =
    controls || groupPanel ? (
      <DataGridToolbar>
        {groupPanel ? (
          <DataGridGroupPanel className="-my-1 min-h-9 flex-1 border-transparent px-0" />
        ) : null}
        {advancedFilter && !quickSearch ? (
          <DataGridAdvancedFilterButton grid={grid} />
        ) : null}
        {undoRedo ? <DataGridHistoryActions grid={grid} /> : null}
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
        {quickSearch ? (
          <DataGridQuickSearch grid={grid} className="ms-auto w-56" />
        ) : null}
        {advancedFilter && quickSearch ? (
          <DataGridAdvancedFilterButton grid={grid} iconOnly />
        ) : null}
      </DataGridToolbar>
    ) : undefined
  const root = (
    <DataGridRoot
      grid={grid}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={framed ? framedGridClass : className}
      style={framed ? undefined : style}
      rowHeight={rowHeight}
      estimatedRowHeight={estimatedRowHeight}
      estimatedDetailRowHeight={estimatedDetailRowHeight}
      headerHeight={headerHeight}
      // the view takes its place at once
      animate={waiting ? false : animate}
      striped={striped}
      toolbar={toolbar}
      aside={
        sidePanel ? (
          <DataGridSidePanel<TData>
            grid={grid}
            {...(sidePanel === true ? {} : sidePanel)}
          />
        ) : undefined
      }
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
  return (
    <>
      {message ? (
        <span role="status" style={visuallyHidden}>
          {message}
        </span>
      ) : null}
      <DataGridFrame
        {...frameProps}
        dir={grid.getDirection()}
        className={cn(!framed && "contents", framed && className)}
        style={framed ? style : undefined}
      >
        {root}
        {chartOpen ? (
          <div
            data-slot="data-grid-chart-panel"
            className="flex flex-none flex-col gap-1 border-t border-border p-2"
          >
            <Button
              variant="ghost"
              size="sm"
              className="self-end"
              onClick={() => setChartSelection(null)}
            >
              {grid.getText().chartClose}
            </Button>
            <Chart
              grid={grid as DataGridInstance<TData, unknown>}
              cellSelection={chartSelection}
              style={{ height: 280 }}
            />
          </div>
        ) : null}
        {statusBar || paging ? (
          <div
            data-slot="data-grid-footer"
            className="flex flex-none flex-wrap items-center justify-end border-t border-border"
          >
            {statusBar ? (
              <DataGridStatusBar grid={grid} className="min-w-64 flex-1">
                {typeof statusBar === "function" ? statusBar : undefined}
              </DataGridStatusBar>
            ) : null}
            {paging ? (
              <DataGridPagination grid={grid} pageSizeOptions={pageSizeOptions}>
                {pagination}
              </DataGridPagination>
            ) : null}
          </div>
        ) : null}
      </DataGridFrame>
    </>
  )
}
