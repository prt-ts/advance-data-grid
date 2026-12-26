"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import {
  useId,
  useImperativeHandle,
  useMemo,
  type ReactNode,
  type Ref,
} from "react"

import type {
  DataGridColumnDef,
  DataGridInstance,
  DataGridOptions,
} from "@/headless/features"
import { DataGridAdvancedFilterButton } from "@/fluent/data-grid-advanced-filter"
import { DataGridBody, type DataGridBodyProps } from "@/fluent/data-grid-body"
import {
  DataGridCellMenu,
  type DataGridCellMenuContext,
} from "@/fluent/data-grid-cell-menu"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/fluent/data-grid-column-menu"
import {
  DataGridExportMenu,
  type DataGridExcelExport,
  type DataGridExportMenuProps,
} from "@/fluent/data-grid-export-menu"
import { DataGridDraftActions } from "@/fluent/data-grid-draft-actions"
import { DataGridFrame, useFramedGridClass } from "@/fluent/data-grid-frame"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridGroupPanel } from "@/fluent/data-grid-group-panel"
import { DataGridHistoryActions } from "@/fluent/data-grid-history-actions"
import {
  DataGridPagination,
  type DataGridPaginationTemplate,
} from "@/fluent/data-grid-pagination"
import { DataGridQuickSearch } from "@/fluent/data-grid-quick-search"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"
import { createRowDragColumn } from "@/fluent/data-grid-row-drag"
import { DataGridRowEditActions } from "@/fluent/data-grid-row-edit-actions"
import { createRowSelectionColumn } from "@/fluent/data-grid-row-selection"
import {
  DataGridSidePanel,
  type DataGridSidePanelProps,
} from "@/fluent/data-grid-side-panel"
import {
  DataGridStatusBar,
  type DataGridStatusBarTemplate,
} from "@/fluent/data-grid-status-bar"
import { DataGridTitle } from "@/fluent/data-grid-title"
import {
  isShown,
  titleLabel,
  ToolbarContent,
  type DataGridTitleContent,
  type DataGridToolbarTemplate,
} from "@/shared/toolbar"
import { DataGridToolbar } from "@/fluent/data-grid-toolbar"
import { useDataGrid } from "@/headless/use-data-grid"
import { PropertyDefaultsContext } from "@/shared/data-grid-context"
import { rowDragColumnId, rowSelectionColumnId } from "@/shared/control-columns"
import { visuallyHidden } from "@/shared/use-filter-row"
import { useWaitingForViews } from "@/shared/use-waiting-for-views"
import { withExcelMenuItem } from "@/shared/excel-menu-item"

const useStyles = makeStyles({
  unframed: { display: "contents" },
  footer: {
    display: "flex",
    flexWrap: "wrap",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "flex-end",
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  statusBar: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: "256px" },
  // the toolbar already frames it
  groupPanel: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: "36px",
    marginBlock: `calc(${tokens.spacingVerticalXS} * -1)`,
    paddingInline: 0,
    border: `${tokens.strokeWidthThin} dashed transparent`,
  },
  ownLine: {
    flexBasis: "100%",
    marginTop: 0,
  },
  quickSearch: { width: "224px" },
  atEnd: { marginInlineStart: "auto" },
})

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
    /** Shows Undo and Redo buttons above the grid. */
    undoRedo?: boolean
    /** Shows the Save and Cancel buttons of `editMode="row"` and `commitMode="batch"` above the grid; `false` when your app has its own. Default true. */
    editActions?: boolean
    /** The Grid, to call its methods from outside, e.g. `saveDraft()`. */
    gridRef?: Ref<DataGridInstance<TData, unknown>>
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
    /** Shows the Group Panel above the grid, under the `title` if there is one. */
    groupPanel?: boolean
    /** Replaces the cell menu's content. */
    cellMenu?: (context: DataGridCellMenuContext<TData>) => ReactNode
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
    /** Shows the number of rows, and count, sum, average, min and max of the selected cells, below the grid; a function draws its content. */
    statusBar?: boolean | DataGridStatusBarTemplate<TData>
    /** Shows the side panel beside the grid; an object sets its panels and open state. */
    sidePanel?: boolean | Omit<DataGridSidePanelProps<TData>, "grid">
    /** Rows-per-page choices of the page controls shown with `enablePagination` or `serverPaging`. */
    pageSizeOptions?: number[]
    /** Replaces the content of the page controls. */
    pagination?: DataGridPaginationTemplate<TData>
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
  undoRedo,
  editActions = true,
  gridRef,
  columnMenu,
  groupPanel: groupPanelProp,
  cellMenu,
  csvExport,
  excelExport,
  quickSearch,
  advancedFilter,
  statusBar: statusBarProp,
  sidePanel,
  pageSizeOptions,
  pagination,
  ...options
}: DataGridProps<TData>) {
  const styles = useStyles()
  const framedGridClass = useFramedGridClass()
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
      const table = context.table as DataGridInstance<TData>
      const next = withExcelMenuItem(items, table, excelExport)
      return cellMenuItems?.(next, context) ?? next
    }
  }, [cellMenuItems, excelExport])
  const grid = useDataGrid({
    ...options,
    columns: gridColumns,
    cellMenuItems: cellMenuWithExcel,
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

  const framed = barShown || sidePanel || statusBar || paging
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
    groupPanel: <DataGridGroupPanel className={styles.groupPanel} />,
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
    quickSearch: (
      <DataGridQuickSearch grid={grid} className={styles.quickSearch} />
    ),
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
            <DataGridQuickSearch
              grid={grid}
              className={mergeClasses(styles.quickSearch, styles.atEnd)}
            />
          ) : null}
          {advancedFilter && quickSearch ? parts.advancedFilter : null}
          {groupPanel && titled ? (
            <DataGridGroupPanel
              className={mergeClasses(styles.groupPanel, styles.ownLine)}
            />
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
        className={mergeClasses(
          !framed && styles.unframed,
          framed && className
        )}
        style={framed ? style : undefined}
      >
        {root}
        {statusBar || paging ? (
          <div data-slot="data-grid-footer" className={styles.footer}>
            {statusBar ? (
              <DataGridStatusBar grid={grid} className={styles.statusBar}>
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
