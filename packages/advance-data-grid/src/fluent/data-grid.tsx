"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ReactNode } from "react"

import type { DataGridOptions } from "@/headless/features"
import { DataGridAdvancedFilterButton } from "@/fluent/data-grid-advanced-filter"
import { DataGridBody } from "@/fluent/data-grid-body"
import {
  DataGridCellMenu,
  type DataGridCellMenuContext,
} from "@/fluent/data-grid-cell-menu"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/fluent/data-grid-column-menu"
import { DataGridFrame, useFramedGridClass } from "@/fluent/data-grid-frame"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridPagination } from "@/fluent/data-grid-pagination"
import { DataGridQuickSearch } from "@/fluent/data-grid-quick-search"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"
import {
  DataGridSidePanel,
  type DataGridSidePanelProps,
} from "@/fluent/data-grid-side-panel"
import { DataGridStatusBar } from "@/fluent/data-grid-status-bar"
import { DataGridToolbar } from "@/fluent/data-grid-toolbar"
import { useDataGrid } from "@/fluent/use-data-grid"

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
  quickSearch: { width: "224px", marginInlineStart: "auto" },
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
    | "headerHeight"
    | "animate"
  > & {
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
    /** Replaces the cell menu's content. */
    cellMenu?: (context: DataGridCellMenuContext<TData>) => ReactNode
    /** Shows a quick search box above the grid. */
    quickSearch?: boolean
    /** Shows an Advanced Filter button above the grid. */
    advancedFilter?: boolean
    /** Shows the number of rows, and count, sum, average, min and max of the selected cells, below the grid. */
    statusBar?: boolean
    /** Shows the side panel beside the grid; an object sets its panels and open state. */
    sidePanel?: boolean | Omit<DataGridSidePanelProps<TData>, "grid">
    /** Rows-per-page choices of the page controls shown with `enablePagination` or `serverPaging`. */
    pageSizeOptions?: number[]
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
  columnMenu,
  cellMenu,
  quickSearch,
  advancedFilter,
  statusBar,
  sidePanel,
  pageSizeOptions,
  ...options
}: DataGridProps<TData>) {
  const styles = useStyles()
  const framedGridClass = useFramedGridClass()
  const grid = useDataGrid(options)
  const paging = grid.getIsServerPaging() || grid.getIsClientPaging()
  const controls = Boolean(quickSearch || advancedFilter)
  const framed = controls || sidePanel || statusBar || paging
  const toolbar = controls ? (
    <DataGridToolbar>
      {advancedFilter && !quickSearch ? (
        <DataGridAdvancedFilterButton grid={grid} />
      ) : null}
      {quickSearch ? (
        <DataGridQuickSearch grid={grid} className={styles.quickSearch} />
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
      headerHeight={headerHeight}
      animate={animate}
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
        cellMenu={
          cellMenu ? (
            <DataGridCellMenu<TData>>{cellMenu}</DataGridCellMenu>
          ) : undefined
        }
      />
    </DataGridRoot>
  )
  return (
    <DataGridFrame
      dir={grid.getDirection()}
      className={mergeClasses(!framed && styles.unframed, framed && className)}
      style={framed ? style : undefined}
    >
      {root}
      {statusBar || paging ? (
        <div data-slot="data-grid-footer" className={styles.footer}>
          {statusBar ? (
            <DataGridStatusBar grid={grid} className={styles.statusBar} />
          ) : null}
          {paging ? (
            <DataGridPagination grid={grid} pageSizeOptions={pageSizeOptions} />
          ) : null}
        </div>
      ) : null}
    </DataGridFrame>
  )
}
