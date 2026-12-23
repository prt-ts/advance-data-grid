interface ColumnPosition {
  column: string
  position: number
  count: number
}

interface RowPosition {
  row: string
  position: number
  count: number
}

// One key per user-visible string. Add new keys here; translations replace them via the `text` option.
export const defaultDataGridText = {
  booleanTrue: "Yes",
  booleanFalse: "No",
  sortOrder: ({ index, count }: { index: number; count: number }) =>
    `Sort order ${index} of ${count}`,
  sparklineSummary: ({
    count,
    first,
    last,
    low,
    high,
  }: {
    count: number
    first: string
    last: string
    low: string
    high: string
  }) =>
    `Trend of ${count === 1 ? "1 value" : `${count} values`} from ${first} to ${last}, low ${low}, high ${high}`,
  sparklineEmpty: "No trend values",
  columnMoveInstructions:
    "To move a column, focus its header and press space. Use the left and right arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
  columnPickedUp: ({ column, position, count }: ColumnPosition) =>
    `Picked up column ${column}, position ${position} of ${count}.`,
  columnOver: ({ column, position, count }: ColumnPosition) =>
    `Column ${column} is over position ${position} of ${count}.`,
  columnNotOver: ({ column }: { column: string }) =>
    `Column ${column} is not over a column.`,
  columnMoved: ({ column, position, count }: ColumnPosition) =>
    `Column ${column} moved to position ${position} of ${count}.`,
  columnMoveCancelled: ({ column }: { column: string }) =>
    `Moving column ${column} was cancelled.`,
  rowMoveInstructions:
    "To move a row, focus its drag handle and press space. Use the up and down arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
  moveRow: ({ row }: { row: string }) => `Move row ${row}`,
  moveRowColumn: "Move row",
  rowPickedUp: ({ row, position, count }: RowPosition) =>
    `Picked up row ${row}, position ${position} of ${count}.`,
  rowOver: ({ row, position, count }: RowPosition) =>
    `Row ${row} is over position ${position} of ${count}.`,
  rowNotOver: ({ row }: { row: string }) => `Row ${row} is not over a row.`,
  rowMoved: ({ row, position, count }: RowPosition) =>
    `Row ${row} moved to position ${position} of ${count}.`,
  rowMoveCancelled: ({ row }: { row: string }) =>
    `Moving row ${row} was cancelled.`,
  groupPanel: "Row grouping",
  groupPanelEmpty: "Drag a column header here to group rows",
  groupPanelExpandAll: "Expand all",
  groupPanelCollapseAll: "Collapse all",
  removeGrouping: ({ column }: { column: string }) =>
    `Remove ${column} grouping`,
  columnOverGroupPanel: ({ column }: { column: string }) =>
    `Column ${column} is over the group panel.`,
  rowsGroupedBy: ({ column, position, count }: ColumnPosition) =>
    `Rows grouped by ${column}, position ${position} of ${count}.`,
  groupPickedUp: ({ column, position, count }: ColumnPosition) =>
    `Picked up group ${column}, position ${position} of ${count}.`,
  groupOver: ({ column, position, count }: ColumnPosition) =>
    `Group ${column} is over position ${position} of ${count}.`,
  groupNotOver: ({ column }: { column: string }) =>
    `Group ${column} is not over a group.`,
  groupMoved: ({ column, position, count }: ColumnPosition) =>
    `Group ${column} moved to position ${position} of ${count}.`,
  groupMoveCancelled: ({ column }: { column: string }) =>
    `Moving group ${column} was cancelled.`,
  sortAscending: ({ column }: { column: string }) => `${column} ascending`,
  sortDescending: ({ column }: { column: string }) => `${column} descending`,
  sortedBy: ({ columns }: { columns: string[] }) =>
    `Sorted by ${columns.join(", then ")}`,
  sortRemoved: "Sort removed",
  selectRow: "Select row",
  selectAllRows: "Select all rows",
  selectAllMatchingRows: "Select all matching rows",
  loadingRows: "Loading rows",
  noRows: "No rows",
  noMatchingRows: "No rows match the filters",
  clearFilters: "Clear filters",
  rowsLoadFailed: "Couldn't load these rows",
  retryLoadingRows: "Retry",
  expandRow: "Expand",
  collapseRow: "Collapse",
  csvExport: "Export",
  csvExportHeading: "Export to CSV",
  csvExportAllRows: "All rows",
  csvExportVisibleRows: "Visible rows",
  csvExportSelectedRows: "Selected rows",
  excelExportHeading: "Export to Excel",
  columnMenuButton: "Column menu",
  columnMenuSortAscending: "Sort ascending",
  columnMenuSortDescending: "Sort descending",
  columnMenuAddToSort: "Add to sort",
  columnMenuClearSort: "Clear sort",
  columnMenuPinStart: "Pin to start",
  columnMenuPinEnd: "Pin to end",
  columnMenuUnpin: "Unpin",
  columnMenuAutoSize: "Auto-size this column",
  columnMenuAutoSizeAll: "Auto-size all columns",
  columnMenuHide: "Hide column",
  columnMenuGroupBy: "Group by this column",
  columnMenuUngroup: "Ungroup",
  find: "Find",
  findInGrid: "Find in grid",
  findPlaceholder: "Find…",
  findNext: "Next match",
  findPrevious: "Previous match",
  findClose: "Close find",
  findNoMatches: "No matches",
  findMatchCount: ({ count }: { count: number }) =>
    count === 1 ? "1 match" : `${count} matches`,
  findMatchPosition: ({ index, count }: { index: number; count: number }) =>
    `${index} of ${count}`,
  setFilterSearch: "Search values",
  setFilterSelectAll: "(Select all)",
  setFilterBlank: "(Blanks)",
  setFilterValues: "Values",
  setFilterNoMatches: "No matching values",
  editCell: ({ column }: { column: string }) => `Edit ${column}`,
  statusBarLabel: "Selection summary",
  statusBarCount: "Count",
  statusBarSum: "Sum",
  statusBarAverage: "Average",
  statusBarMin: "Min",
  statusBarMax: "Max",
  filterRowInput: ({ column }: { column: string }) => `${column} filter`,
  filterRowAny: "Any",
  filterRowNone: "No filter",
  filterRowCondition: ({
    condition,
    values,
  }: {
    condition: string
    values: string[]
  }) => [condition, values.join(" – ")].filter(Boolean).join(" "),
  filterRowJoin: ({
    conditions,
    join,
  }: {
    conditions: string[]
    join: "and" | "or"
  }) => conditions.join(join === "or" ? " or " : " and "),
  filterRowCustom: "Custom filter",
  filterRowSetSelected: ({ count }: { count: number }) => `${count} selected`,
  columnMenuAggregation: "Aggregation",
  aggregationNone: "None",
  aggregationSum: "Sum",
  aggregationAverage: "Average",
  aggregationCount: "Count",
  aggregationMin: "Min",
  aggregationMax: "Max",
  aggregationFirst: "First",
  aggregationLast: "Last",
  aggregationMedian: "Median",
  grandTotal: "Total",
  pivotTotal: "Total",
  pivotBlank: "(Blank)",
  pivotValueHeader: ({
    aggregation,
    column,
  }: {
    aggregation: string
    column: string
  }) => (aggregation ? `${aggregation} of ${column}` : column),
  sidePanel: "Side panel",
  sidePanelColumns: "Columns",
  sidePanelFilters: "Filters",
  closeSidePanel: "Close side panel",
  columnsPanelSearch: "Search columns",
  columnsPanelToggleAll: "All columns",
  columnsPanelNoMatches: "No matching columns",
  columnsPanelMoveColumn: ({ column }: { column: string }) => `Move ${column}`,
  columnsPanelMoveInstructions:
    "To move a column, focus its drag handle and press space. Use the up and down arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
  filtersPanelEmpty: "No active filters",
  filtersPanelAdd: "Add filter",
  filtersPanelAddPlaceholder: "Choose a column…",
  filtersPanelQuickSearch: "Quick Search",
  clearColumnFilter: ({ column }: { column: string }) =>
    `Clear ${column} filter`,
  clearQuickSearch: "Clear quick search",
  sidePanelPivot: "Pivot",
  pivotPanelMode: "Pivot Mode",
  pivotPanelColumns: "Columns",
  pivotPanelRowGroups: "Row groups",
  pivotPanelColumnLabels: "Column labels",
  pivotPanelValues: "Values",
  pivotPanelAreaEmpty: "Drag columns here",
  pivotPanelDragColumn: ({ column }: { column: string }) => `Drag ${column}`,
  pivotPanelMoveColumn: ({ column }: { column: string }) => `Move ${column}`,
  pivotPanelGroupBy: ({ column }: { column: string }) =>
    `Group rows by ${column}`,
  pivotPanelPivotBy: ({ column }: { column: string }) => `Pivot by ${column}`,
  pivotPanelAddValue: ({ column }: { column: string }) =>
    `Add ${column} to values`,
  pivotPanelRemove: ({ column, area }: { column: string; area: string }) =>
    `Remove ${column} from ${area}`,
  pivotPanelAggregation: ({ column }: { column: string }) =>
    `Aggregation for ${column}`,
  pivotPanelMoveInstructions:
    "To move a column, focus its drag handle and press space. Use the arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
  pivotPanelPickedUp: ({ column }: { column: string }) =>
    `Picked up ${column}.`,
  pivotPanelOver: ({ column, area }: { column: string; area: string }) =>
    `${column} is over ${area}.`,
  pivotPanelDropped: ({ column, area }: { column: string; area: string }) =>
    `${column} was dropped in ${area}.`,
  pivotPanelCancelled: ({ column }: { column: string }) =>
    `Moving ${column} was cancelled.`,
}

export type DataGridText = typeof defaultDataGridText
