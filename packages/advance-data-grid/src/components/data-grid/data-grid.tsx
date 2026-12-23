"use client"

import type { CellSelectionState, RowData } from "@tanstack/react-table"
import {
  useMemo,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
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
import { DataGridGroupPanel } from "@/components/data-grid/data-grid-group-panel"
import { DataGridHeader } from "@/components/data-grid/data-grid-header"
import { DataGridQuickSearch } from "@/components/data-grid/data-grid-quick-search"
import { DataGridToolbar } from "@/components/data-grid/data-grid-toolbar"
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
import { Button } from "@/components/ui/button"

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
      const next = [...items]
      const { table } = context
      if (excelExport) {
        const at = next.findIndex((item) => item.id === "exportCsv")
        next.splice(at < 0 ? next.length : at + 1, 0, {
          id: "exportExcel",
          label: table.getText().excelExportHeading,
          group: "export",
          onSelect: () =>
            excelExport(table as DataGridInstance<TData>, { rows: "visible" }),
        })
      }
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
  const chartPanel =
    Chart && chartSelection ? (
      <div
        data-slot="data-grid-chart-panel"
        className="mt-2 flex flex-col gap-1"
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
    ) : null
  if (
    !csvExport &&
    !excelExport &&
    !quickSearch &&
    !advancedFilter &&
    !statusBar &&
    !paging &&
    !toolbar &&
    !chartPanel
  ) {
    return root
  }
  return (
    <>
      {csvExport || excelExport || quickSearch || advancedFilter || toolbar ? (
        <DataGridToolbar>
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
        </DataGridToolbar>
      ) : null}
      {root}
      {chartPanel}
      {statusBar ? <DataGridStatusBar grid={grid} /> : null}
      {paging ? (
        <DataGridPagination grid={grid} pageSizeOptions={pageSizeOptions} />
      ) : null}
    </>
  )
}
