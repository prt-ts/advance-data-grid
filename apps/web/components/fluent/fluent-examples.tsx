"use client"

import dynamic from "next/dynamic"
import type { ComponentType } from "react"

/** The examples that run on the Fluent Grid, by slug. */
export const fluentExamples: Record<string, ComponentType> = {
  "full-layout": dynamic(() =>
    import("@/examples/full-layout").then((module) => module.FullLayoutExample)
  ),
  "csv-export": dynamic(() =>
    import("@/examples/csv-export").then((module) => module.CsvExportExample)
  ),
  "basic-grid": dynamic(() =>
    import("@/examples/basic-grid").then((module) => module.BasicGridExample)
  ),
  "virtual-scrolling": dynamic(() =>
    import("@/examples/virtual-scrolling").then(
      (module) => module.VirtualScrollingExample
    )
  ),
  "client-paging": dynamic(() =>
    import("@/examples/client-paging").then(
      (module) => module.ClientPagingExample
    )
  ),
  "header-templates": dynamic(() =>
    import("@/examples/header-templates").then(
      (module) => module.HeaderTemplatesExample
    )
  ),
  "footer-templates": dynamic(() =>
    import("@/examples/footer-templates").then(
      (module) => module.FooterTemplatesExample
    )
  ),
  sorting: dynamic(() =>
    import("@/examples/sorting").then((module) => module.SortingExample)
  ),
  "column-pinning": dynamic(() =>
    import("@/examples/column-pinning").then(
      (module) => module.ColumnPinningExample
    )
  ),
  "row-pinning": dynamic(() =>
    import("@/examples/row-pinning").then((module) => module.RowPinningExample)
  ),
  "column-reordering": dynamic(() =>
    import("@/examples/column-reordering").then(
      (module) => module.ColumnReorderingExample
    )
  ),
  "cell-flash": dynamic(() =>
    import("@/examples/cell-flash").then((module) => module.CellFlashExample)
  ),
  "tree-data": dynamic(() =>
    import("@/examples/tree-data").then((module) => module.TreeDataExample)
  ),
  "row-selection": dynamic(() =>
    import("@/examples/row-selection").then(
      (module) => module.RowSelectionExample
    )
  ),
  "row-navigation": dynamic(() =>
    import("@/examples/row-navigation").then(
      (module) => module.RowNavigationExample
    )
  ),
  "server-select-all": dynamic(() =>
    import("@/examples/server-select-all").then(
      (module) => module.ServerSelectAllExample
    )
  ),
  "borders-and-stripes": dynamic(() =>
    import("@/examples/borders-and-stripes").then(
      (module) => module.BordersAndStripesExample
    )
  ),
  "row-heights": dynamic(() =>
    import("@/examples/row-heights").then((module) => module.RowHeightsExample)
  ),
  "column-sizing": dynamic(() =>
    import("@/examples/column-sizing").then(
      (module) => module.ColumnSizingExample
    )
  ),
  "cell-ranges": dynamic(() =>
    import("@/examples/cell-ranges").then((module) => module.CellRangesExample)
  ),
  "loading-and-empty-states": dynamic(() =>
    import("@/examples/loading-and-empty-states").then(
      (module) => module.LoadingAndEmptyStatesExample
    )
  ),
  "merged-cells": dynamic(() =>
    import("@/examples/merged-cells").then(
      (module) => module.MergedCellsExample
    )
  ),
  "remember-state": dynamic(() =>
    import("@/examples/remember-state").then(
      (module) => module.RememberStateExample
    )
  ),
  "saved-views": dynamic(() =>
    import("@/examples/saved-views").then((module) => module.SavedViewsExample)
  ),
  "saving-layout": dynamic(() =>
    import("@/examples/saving-layout").then(
      (module) => module.SavingLayoutExample
    )
  ),
  "right-to-left": dynamic(() =>
    import("@/examples/right-to-left").then(
      (module) => module.RightToLeftExample
    )
  ),
  "excel-export": dynamic(() =>
    import("@/examples/excel-export").then(
      (module) => module.ExcelExportExample
    )
  ),
  "detail-rows": dynamic(() =>
    import("@/examples/detail-rows").then((module) => module.DetailRowsExample)
  ),
  filtering: dynamic(() =>
    import("@/examples/filtering").then((module) => module.FilteringExample)
  ),
  find: dynamic(() =>
    import("@/examples/find").then((module) => module.FindExample)
  ),
  "categorical-filters": dynamic(() =>
    import("@/examples/categorical-filters").then(
      (module) => module.CategoricalFiltersExample
    )
  ),
  "set-filter": dynamic(() =>
    import("@/examples/set-filter").then((module) => module.SetFilterExample)
  ),
  "filter-row": dynamic(() =>
    import("@/examples/filter-row").then((module) => module.FilterRowExample)
  ),
  "advanced-filter": dynamic(() =>
    import("@/examples/advanced-filter").then(
      (module) => module.AdvancedFilterExample
    )
  ),
  "keyboard-navigation": dynamic(() =>
    import("@/examples/keyboard-navigation").then(
      (module) => module.KeyboardNavigationExample
    )
  ),
  "column-groups": dynamic(() =>
    import("@/examples/column-groups").then(
      (module) => module.ColumnGroupsExample
    )
  ),
  "side-panel": dynamic(() =>
    import("@/examples/side-panel").then((module) => module.SidePanelExample)
  ),
  "column-menu": dynamic(() =>
    import("@/examples/column-menu").then((module) => module.ColumnMenuExample)
  ),
  "row-grouping": dynamic(() =>
    import("@/examples/row-grouping").then(
      (module) => module.RowGroupingExample
    )
  ),
  "group-tree": dynamic(() =>
    import("@/examples/group-tree").then((module) => module.GroupTreeExample)
  ),
  aggregations: dynamic(() =>
    import("@/examples/aggregations").then(
      (module) => module.AggregationsExample
    )
  ),
  "pivot-mode": dynamic(() =>
    import("@/examples/pivot-mode").then((module) => module.PivotModeExample)
  ),
  "pivot-panel": dynamic(() =>
    import("@/examples/pivot-panel").then((module) => module.PivotPanelExample)
  ),
  "row-dragging": dynamic(() =>
    import("@/examples/row-dragging").then(
      (module) => module.RowDraggingExample
    )
  ),
  "server-endless-scrolling": dynamic(() =>
    import("@/examples/server-endless-scrolling").then(
      (module) => module.ServerEndlessScrollingExample
    )
  ),
  "server-set-filter": dynamic(() =>
    import("@/examples/server-set-filter").then(
      (module) => module.ServerSetFilterExample
    )
  ),
  "server-paging": dynamic(() =>
    import("@/examples/server-paging").then(
      (module) => module.ServerPagingExample
    )
  ),
  "server-row-grouping": dynamic(() =>
    import("@/examples/server-row-grouping").then(
      (module) => module.ServerRowGroupingExample
    )
  ),
  "server-pivot": dynamic(() =>
    import("@/examples/server-pivot").then(
      (module) => module.ServerPivotExample
    )
  ),
  editing: dynamic(() =>
    import("@/examples/editing").then((module) => module.EditingExample)
  ),
  "choice-editors": dynamic(() =>
    import("@/examples/choice-editors").then(
      (module) => module.ChoiceEditorsExample
    )
  ),
  "undo-redo": dynamic(() =>
    import("@/examples/undo-redo").then((module) => module.UndoRedoExample)
  ),
  "cell-editors": dynamic(() =>
    import("@/examples/cell-editors").then(
      (module) => module.CellEditorsExample
    )
  ),
  "popup-editors": dynamic(() =>
    import("@/examples/popup-editors").then(
      (module) => module.PopupEditorsExample
    )
  ),
  formulas: dynamic(() =>
    import("@/examples/formulas").then((module) => module.FormulasExample)
  ),
  "draft-saving": dynamic(() =>
    import("@/examples/draft-saving").then(
      (module) => module.DraftSavingExample
    )
  ),
  "server-saving": dynamic(() =>
    import("@/examples/server-saving").then(
      (module) => module.ServerSavingExample
    )
  ),
  validation: dynamic(() =>
    import("@/examples/validation").then((module) => module.ValidationExample)
  ),
  "row-editing": dynamic(() =>
    import("@/examples/row-editing").then((module) => module.RowEditingExample)
  ),
  "fill-handle": dynamic(() =>
    import("@/examples/fill-handle").then((module) => module.FillHandleExample)
  ),
  clipboard: dynamic(() =>
    import("@/examples/clipboard").then((module) => module.ClipboardExample)
  ),
  "cell-menu": dynamic(() =>
    import("@/examples/cell-menu").then((module) => module.CellMenuExample)
  ),
  sparklines: dynamic(() =>
    import("@/examples/sparklines").then((module) => module.SparklinesExample)
  ),
  "data-wrangler": dynamic(() =>
    import("@/examples/data-wrangler").then(
      (module) => module.DataWranglerExample
    )
  ),
  "data-wrangler-nested": dynamic(() =>
    import("@/examples/data-wrangler-nested").then(
      (module) => module.DataWranglerNestedExample
    )
  ),
  "data-wrangler-review": dynamic(() =>
    import("@/examples/data-wrangler-review").then(
      (module) => module.DataWranglerReviewExample
    )
  ),
  "data-wrangler-workbook": dynamic(() =>
    import("@/examples/data-wrangler-workbook").then(
      (module) => module.DataWranglerWorkbookExample
    )
  ),
}
