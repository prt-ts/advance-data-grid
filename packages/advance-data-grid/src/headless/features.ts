import {
  cellSelectionFeature,
  cellSpanningFeature,
  columnFacetingFeature,
  columnFilteringFeature,
  columnGroupingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnOrderingFeature,
  filterFns,
  rowSelectionFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createColumnHelper,
  rowPinningFeature,
  rowPaginationFeature,
  createExpandedRowModel,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  rowAggregationFeature,
  globalFilteringFeature,
  rowExpandingFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type Cell,
  type CellData,
  type Column,
  type ColumnDef,
  type Header,
  type ReactTable,
  type Row,
  type RowData,
  type TableOptions,
  type TableState,
} from "@tanstack/react-table"

import { cellFlashFeature } from "@/headless/cell-flash-feature"
import { columnGroupFeature } from "@/headless/column-group-feature"
import { columnDataTypeFeature } from "@/headless/column-data-type-feature"
import { loadingSkeletonFeature } from "@/headless/loading-skeleton-feature"
import { columnFillFeature } from "@/headless/column-fill-feature"
import { densityFeature } from "@/headless/density-feature"
import { keyboardNavigationFeature } from "@/headless/keyboard-navigation-feature"
import { rowNavigationFeature } from "@/headless/row-navigation-feature"
import { cellEditingFeature } from "@/headless/cell-editing-feature"
import { editHistoryFeature } from "@/headless/edit-history-feature"
import { cellFormulaFeature } from "@/headless/cell-formula-feature"
import { editDraftFeature } from "@/headless/edit-draft-feature"
import { clipboardFeature } from "@/headless/clipboard-feature"
import { rowEditingFeature } from "@/headless/row-editing-feature"
import { cellRangeFeature } from "@/headless/cell-range-feature"
import { fillHandleFeature } from "@/headless/fill-handle-feature"
import { columnReorderingFeature } from "@/headless/column-reordering-feature"
import { conditionFilterFeature } from "@/headless/condition-filter-feature"
import {
  advancedFilterFeature,
  createAdvancedFilteredRowModel,
} from "@/headless/advanced-filter-feature"
import { quickSearchFeature } from "@/headless/quick-search-feature"
import { findFeature } from "@/headless/find-feature"
import { helpFeature } from "@/headless/help-feature"
import { setFilterFeature } from "@/headless/set-filter-feature"
import { filterRowFeature } from "@/headless/filter-row-feature"
import { columnFilterUIFeature } from "@/headless/column-filter-ui-feature"
import {
  createGroupTreeSortedRowModel,
  groupTreeFeature,
} from "@/headless/group-tree-feature"
import { rowGroupingFeature } from "@/headless/row-grouping-feature"
import {
  createPivotGroupedRowModel,
  pivotModeFeature,
} from "@/headless/pivot-mode-feature"
import { fixedColumnFeature } from "@/headless/fixed-column-feature"
import { rowSelectAllFeature } from "@/headless/row-select-all-feature"
import {
  createTreeDataCoreRowModel,
  treeDataFeature,
} from "@/headless/tree-data-feature"
import { columnTextWrapFeature } from "@/headless/column-text-wrap-feature"
import { gridDirectionFeature } from "@/headless/grid-direction-feature"
import { gridTextFeature } from "@/headless/grid-text-feature"
import { detailRowFeature } from "@/headless/detail-row-feature"
import { multiSortModifierFeature } from "@/headless/multi-sort-modifier-feature"
import { columnMenuFeature } from "@/headless/column-menu-feature"
import { cellMenuFeature } from "@/headless/cell-menu-feature"
import { rowDraggingFeature } from "@/headless/row-dragging-feature"
import { savedViewsFeature } from "@/headless/saved-views-feature"
import { rememberStateFeature } from "@/headless/remember-state-feature"
import { gridPropertiesFeature } from "@/headless/grid-properties-feature"
import { gridLayoutFeature } from "@/headless/grid-layout-feature"
import {
  createServerCoreRowModel,
  serverRowModelFeature,
} from "@/headless/server-row-model-feature"
import {
  clientPagingFeature,
  createClientPagedRowModel,
} from "@/headless/client-paging-feature"
import { serverPagingFeature } from "@/headless/server-paging-feature"
import {
  aggregationFeature,
  builtInAggregationFns,
  createAggregatedGroupedRowModel,
  type AggregationFnRegistry,
} from "@/headless/aggregation-feature"

// any string names an Aggregation: consumers register more through the `aggregationFns` option
const aggregationFns: Record<
  keyof typeof builtInAggregationFns | (string & {}),
  AggregationFnRegistry[string]
> = builtInAggregationFns

export const dataGridFeatures = tableFeatures({
  filterFns,
  rowSelectionFeature,
  rowSelectAllFeature,
  columnSizingFeature,
  columnPinningFeature,
  // after columnPinningFeature: it adds the fixed columns to the pinned ones
  fixedColumnFeature,
  columnResizingFeature,
  columnDataTypeFeature,
  loadingSkeletonFeature,
  rowPinningFeature,
  densityFeature,
  columnTextWrapFeature,
  gridTextFeature,
  gridDirectionFeature,
  rowSortingFeature,
  multiSortModifierFeature,
  sortedRowModel: createGroupTreeSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
  cellSelectionFeature,
  cellSpanningFeature,
  keyboardNavigationFeature,
  rowNavigationFeature,
  cellEditingFeature,
  editDraftFeature,
  rowEditingFeature,
  editHistoryFeature,
  // after columnDataTypeFeature: it replaces getFormattedValue
  cellFormulaFeature,
  clipboardFeature,
  cellRangeFeature,
  fillHandleFeature,
  columnOrderingFeature,
  columnVisibilityFeature,
  columnReorderingFeature,
  columnGroupFeature,
  columnMenuFeature,
  cellMenuFeature,
  cellFlashFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createAdvancedFilteredRowModel(),
  conditionFilterFeature,
  advancedFilterFeature,
  quickSearchFeature,
  findFeature,
  helpFeature,
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
  setFilterFeature,
  filterRowFeature,
  columnFilterUIFeature,
  rowExpandingFeature,
  expandedRowModel: createExpandedRowModel(),
  detailRowFeature,
  treeDataFeature,
  serverRowModelFeature,
  coreRowModel: createServerCoreRowModel(createTreeDataCoreRowModel()),
  rowPaginationFeature,
  serverPagingFeature,
  // after cellSelectionFeature: it extends setFocusedCell
  clientPagingFeature,
  paginatedRowModel: createClientPagedRowModel(),
  columnGroupingFeature,
  groupedRowModel: createPivotGroupedRowModel(
    createAggregatedGroupedRowModel()
  ),
  rowGroupingFeature,
  pivotModeFeature,
  rowAggregationFeature,
  aggregationFns,
  rowDraggingFeature,
  gridPropertiesFeature,
  gridLayoutFeature,
  savedViewsFeature,
  rememberStateFeature,
  // after the grouping, aggregation, pivot and formula features: it extends their cells
  groupTreeFeature,
  // after the sizing, pinning and visibility features: it replaces their size calculations
  columnFillFeature,
  // last: it patches columns that earlier features built while the table was constructed
  aggregationFeature,
})

export type DataGridFeatures = typeof dataGridFeatures

export type DataGridOptions<TData extends RowData> = Omit<
  TableOptions<DataGridFeatures, TData>,
  "features" | "data"
> & {
  /** The rows of a Client Row Model; leave out when a `dataSource` supplies them. */
  data?: TableOptions<DataGridFeatures, TData>["data"]
  /** The capabilities to register, read once; `dataGridFeatures` when omitted. Leave entries out to drop them (headless use: the building blocks expect the full set). */
  features?: Partial<DataGridFeatures>
}

/** The registry to build a Grid with; `aggregationFeature` stays last. */
export function resolveDataGridFeatures(
  features: Partial<DataGridFeatures> = dataGridFeatures
): DataGridFeatures {
  if (features === dataGridFeatures) return dataGridFeatures
  const { aggregationFeature: last, ...rest } = features
  return (
    last ? { ...rest, aggregationFeature: last } : rest
  ) as DataGridFeatures
}

export type DataGridState = TableState<DataGridFeatures>

export type DataGridInstance<
  TData extends RowData,
  TSelected = DataGridState,
> = ReactTable<DataGridFeatures, TData, TSelected>

export type DataGridColumnDef<
  TData extends RowData,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- columns mix value types
  TValue extends CellData = any,
> = ColumnDef<DataGridFeatures, TData, TValue>

export type GridRow<TData extends RowData> = Row<DataGridFeatures, TData>
export type GridColumn<
  TData extends RowData,
  TValue extends CellData = CellData,
> = Column<DataGridFeatures, TData, TValue>
export type GridCell<
  TData extends RowData,
  TValue extends CellData = CellData,
> = Cell<DataGridFeatures, TData, TValue>
export type GridHeader<
  TData extends RowData,
  TValue extends CellData = CellData,
> = Header<DataGridFeatures, TData, TValue>

export function createDataGridColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataGridFeatures, TData>()
}
