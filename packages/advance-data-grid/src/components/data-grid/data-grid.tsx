"use client"

import type { CellSelectionState, RowData } from "@tanstack/react-table"
import {
  useId,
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
import { PropertyDefaultsContext } from "@/shared/data-grid-context"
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
import { DataGridTitle } from "@/components/data-grid/data-grid-title"
import {
  isShown,
  titleLabel,
  ToolbarContent,
  type DataGridTitleContent,
  type DataGridToolbarTemplate,
} from "@/shared/toolbar"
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
    | "bordered"
  > &
  Pick<DataGridBodyProps<TData>, "emptyState"> & {
    /** Shows a title at the start of the bar above the grid; a function gets the Grid and its row counts. It names the Grid when there is no `aria-label`. */
    title?: DataGridTitleContent<TData>
    /** Smaller text under the title; a function gets the Grid and its row counts. */
    description?: DataGridTitleContent<TData>
    /** Draws the content of the bar above the grid; `parts` has the built-in pieces. */
    toolbar?: DataGridToolbarTemplate<TData>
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
    /** Shows the Group Panel above the grid, under the `title` if there is one. */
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
  bordered,
  emptyState,
  title,
  description,
  toolbar: toolbarTemplate,
  csvExport,
  excelExport,
  quickSearch,
  advancedFilter,
  undoRedo,
  editActions = true,
  gridRef,
  columnMenu,
  cellMenu,
  groupPanel: groupPanelProp,
  statusBar: statusBarProp,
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
  const titleId = useId()
  const properties = grid.getProperties()
  const groupPanel = toolbarTemplate
    ? groupPanelProp
    : (properties.groupPanel ?? groupPanelProp)
  const statusBar =
    properties.statusBar === undefined
      ? statusBarProp
      : properties.statusBar && (statusBarProp || true)
  const { waiting, frameProps, message } = useWaitingForViews(grid)
  const paging = grid.getIsServerPaging() || grid.getIsClientPaging()
  const draftActions = editActions && options.commitMode === "batch"
  const rowEditActions = editActions && grid.options.editMode === "row"
  const titled = isShown(title) || isShown(description)
  const barShown =
    titled ||
    toolbarTemplate !== undefined ||
    Boolean(
      groupPanel ||
      csvExport ||
      excelExport ||
      quickSearch ||
      advancedFilter ||
      undoRedo ||
      draftActions ||
      rowEditActions
    )
  const chartOpen = Chart !== undefined && chartSelection !== null
  const framed = barShown || sidePanel || statusBar || paging || chartOpen
  const csv = csvExport ?? !excelExport
  const parts = {
    title: titled ? (
      <DataGridTitle<TData>
        grid={grid}
        title={title}
        description={description}
        titleId={toolbarTemplate ? undefined : titleId}
      />
    ) : null,
    groupPanel: (
      <DataGridGroupPanel className="-my-1 min-h-9 flex-1 border-transparent px-0" />
    ),
    undoRedo: <DataGridHistoryActions grid={grid} />,
    rowEditActions: rowEditActions ? (
      <DataGridRowEditActions grid={grid} />
    ) : null,
    draftActions: draftActions ? <DataGridDraftActions grid={grid} /> : null,
    exportMenu:
      csv || excelExport ? (
        <DataGridExportMenu
          grid={grid}
          {...(typeof csvExport === "object" ? csvExport : {})}
          csv={!!csv}
          excel={excelExport}
        />
      ) : null,
    quickSearch: <DataGridQuickSearch grid={grid} className="w-56" />,
    advancedFilter: (
      <DataGridAdvancedFilterButton grid={grid} iconOnly={!!quickSearch} />
    ),
  }
  const toolbar = barShown ? (
    <DataGridToolbar>
      {toolbarTemplate ? (
        <>
          {" "}
          <ToolbarContent
            grid={grid}
            template={toolbarTemplate}
            parts={parts}
          />
          {/* names the Grid, wherever the template puts the title */}
          {isShown(title) && typeof title !== "string" ? (
            <div hidden>
              <DataGridTitle<TData>
                grid={grid}
                title={title}
                titleId={titleId}
              />
            </div>
          ) : null}
        </>
      ) : (
        <>
          {parts.title}
          {groupPanel && !titled ? parts.groupPanel : null}
          {advancedFilter && !quickSearch ? parts.advancedFilter : null}
          {undoRedo ? parts.undoRedo : null}
          {parts.rowEditActions}
          {parts.draftActions}
          {csvExport || excelExport ? parts.exportMenu : null}
          {quickSearch ? (
            <DataGridQuickSearch grid={grid} className="ms-auto w-56" />
          ) : null}
          {advancedFilter && quickSearch ? parts.advancedFilter : null}
          {groupPanel && titled ? (
            <DataGridGroupPanel className="-mb-1 min-h-9 basis-full border-transparent px-0" />
          ) : null}
        </>
      )}
    </DataGridToolbar>
  ) : undefined
  const root = (
    <DataGridRoot
      grid={grid}
      {...titleLabel(title, titleId, {
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
      })}
      className={framed ? framedGridClass : className}
      style={framed ? undefined : style}
      rowHeight={rowHeight}
      estimatedRowHeight={estimatedRowHeight}
      estimatedDetailRowHeight={estimatedDetailRowHeight}
      headerHeight={headerHeight}
      // the view takes its place at once
      animate={waiting ? false : animate}
      striped={striped}
      bordered={bordered}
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
  const defaults = {
    grid,
    // a toolbar template places the Group Panel itself
    groupPanel: toolbarTemplate ? undefined : Boolean(groupPanelProp),
    statusBar: Boolean(statusBarProp),
    pageSizeOptions,
  }
  return (
    <PropertyDefaultsContext.Provider value={defaults}>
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
    </PropertyDefaultsContext.Provider>
  )
}
