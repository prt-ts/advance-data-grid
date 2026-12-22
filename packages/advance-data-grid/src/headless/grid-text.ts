interface ColumnPosition {
  column: string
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
  expandRow: "Expand",
  collapseRow: "Collapse",
  csvExport: "Export",
  csvExportHeading: "Export to CSV",
  csvExportAllRows: "All rows",
  csvExportVisibleRows: "Visible rows",
  csvExportSelectedRows: "Selected rows",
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
}

export type DataGridText = typeof defaultDataGridText
