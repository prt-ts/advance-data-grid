export interface ColumnPosition {
  column: string
  position: number
  count: number
}

export interface ViewPosition {
  view: string
  position: number
  count: number
}

export interface RowPosition {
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
  selectLoadedRows: "Select loaded rows",
  clearRowSelection: "Clear selection",
  rowSelectionOptions: "Selection options",
  loadingRows: "Loading rows",
  noRows: "No rows",
  noMatchingRows: "No rows match the filters",
  clearFilters: "Clear filters",
  rowsLoadFailed: "Couldn't load these rows",
  retryLoadingRows: "Retry",
  advancedFilter: "Advanced filter",
  advancedFilterFiltered: "Advanced filter (filtered)",
  advancedFilterMatch: "Match",
  advancedFilterAnd: "All (AND)",
  advancedFilterOr: "Any (OR)",
  advancedFilterCondition: ({ index }: { index: number }) =>
    `Condition ${index}`,
  advancedFilterGroup: ({ index }: { index: number }) => `Group ${index}`,
  advancedFilterColumn: "Column",
  advancedFilterOperator: "Condition",
  advancedFilterValue: "Value",
  advancedFilterFrom: "From",
  advancedFilterTo: "To",
  advancedFilterAddCondition: "Add condition",
  advancedFilterAddGroup: "Add group",
  advancedFilterRemoveCondition: "Remove condition",
  advancedFilterRemoveGroup: "Remove group",
  advancedFilterClear: "Clear",
  advancedFilterEmpty: "No conditions yet",
  paginationLabel: "Pagination",
  paginationPageSize: "Rows per page",
  paginationFirstPage: "First page",
  paginationPreviousPage: "Previous page",
  paginationNextPage: "Next page",
  paginationLastPage: "Last page",
  paginationPage: ({ page }: { page: string }) => `Page ${page}`,
  paginationRange: ({
    first,
    last,
    count,
  }: {
    first: string
    last: string
    count?: string
  }) =>
    count === undefined ? `${first}–${last}` : `${first}–${last} of ${count}`,
  expandRow: "Expand",
  collapseRow: "Collapse",
  csvExport: "Export",
  help: "Help",
  helpSearch: "Search help",
  helpTopics: "Help topics",
  helpNoMatches: "Nothing in Help matches your search",
  helpClose: "Close help",
  helpToSidePanel: "Open in side panel",
  helpToPopup: "Open in popup",
  helpKeysOr: "or",
  csvExportHeading: "Export to CSV",
  csvExportAllRows: "All rows",
  csvExportVisibleRows: "Visible rows",
  csvExportSelectedRows: "Selected rows",
  excelExportHeading: "Export to Excel",
  columnMenuButton: "Column menu",
  sortColumn: "Sort",
  columnMenuSortAscending: "Sort ascending",
  columnMenuSortDescending: "Sort descending",
  columnMenuAddToSort: "Add to sort",
  columnMenuClearSort: "Clear sort",
  columnMenuPinStart: "Pin to start",
  columnMenuPinEnd: "Pin to end",
  columnMenuUnpin: "Unpin",
  columnMenuAutoSize: "Auto-size this column",
  columnMenuAutoSizeAll: "Auto-size all columns",
  columnMenuSelect: "Select column",
  columnMenuUnselect: "Unselect column",
  columnMenuHide: "Hide column",
  columnMenuGroupBy: "Group by this column",
  columnMenuMakeTree: "Make tree by this column",
  columnMenuUngroup: "Ungroup",
  columnMenuUngroupColumn: ({ column }: { column: string }) =>
    `Ungroup ${column}`,
  cellMenu: "Cell menu",
  cellMenuCopy: "Copy",
  cellMenuCopyWithHeaders: "Copy with headers",
  cellMenuCut: "Cut",
  cellMenuPaste: "Paste",
  cellMenuPinRowTop: "Pin row to top",
  cellMenuPinRowBottom: "Pin row to bottom",
  cellMenuUnpinRow: "Unpin row",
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
  setFilterLoading: "Loading values",
  setFilterLoadFailed: "Couldn't load values",
  setFilterRetry: "Retry",
  editCell: ({ column }: { column: string }) => `Edit ${column}`,
  ratingValue: ({ value, max }: { value: number; max: number }) =>
    `${value} of ${max}`,
  pickColour: "Pick a colour",
  editNewLineHint: "Alt+Enter adds a line",
  editPreviousMonth: "Previous month",
  editNextMonth: "Next month",
  editTimeOptions: "Times",
  editOptions: "Options",
  editMultiSelectHint: "Space ticks an option, Enter saves",
  editLoadingOptions: "Loading…",
  editNoOptions: "No matches",
  editClearSelection: "Clear selection",
  editTagsHint: "Enter adds a tag, Backspace removes one",
  editRemoveTag: ({ tag }: { tag: string }) => `Remove ${tag}`,
  dirtyCell: "Unsaved change",
  cellSaveFailed: ({ error }: { error: string }) => `Not saved: ${error}`,
  historyActions: "Edit history",
  undo: "Undo",
  redo: "Redo",
  draftActions: "Unsaved changes",
  draftChangeCount: ({ count }: { count: number }) =>
    count === 1 ? "1 unsaved change" : `${count} unsaved changes`,
  saveDraft: "Save",
  discardDraft: "Discard",
  validatingCell: "Checking value",
  invalidCell: ({ column, error }: { column: string; error: string }) =>
    `${column}: ${error}`,
  draftNotSaved: ({ count }: { count: number }) =>
    count === 1
      ? "1 change not saved: fix its error first"
      : `${count} changes not saved: fix their errors first`,
  rowEditActions: "Row editing",
  saveRow: "Save row",
  cancelRowEdit: "Cancel",
  rowHasInvalidCells: "Fix the row's errors before saving",
  statusBarLabel: "Status bar",
  statusBarRows: "Rows",
  statusBarFilteredRows: ({ shown, total }: { shown: string; total: string }) =>
    `${shown} of ${total}`,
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
  formulaErrorDivideByZero: "The formula divides by zero",
  formulaErrorValue: "The formula uses a value of the wrong type",
  formulaErrorReference: "The formula refers to a cell that no longer exists",
  formulaErrorName: "The formula uses an unknown function or name",
  formulaErrorNumber: "The formula's result is not a valid number",
  formulaErrorNotAvailable:
    "A function in the formula has the wrong number of arguments",
  formulaErrorCycle: "The formula refers back to its own cell",
  formulaErrorSyntax: "The formula could not be read",
  sidePanel: "Side panel",
  sidePanelResize: "Resize side panel",
  sidePanelColumns: "Columns",
  sidePanelFilters: "Filters",
  sidePanelViews: "Views",
  sidePanelProperties: "Properties",
  rowNumberColumn: "#",
  propertiesActions: "Actions",
  propertiesAppearance: "Appearance",
  propertiesShow: "Show",
  propertiesRows: "Rows and columns",
  propertiesEditing: "Editing and copying",
  propertiesReset: "Reset properties",
  propertyExpandAll: "Expand all",
  propertyCollapseAll: "Collapse all",
  propertyExpandColumnGroups: "Expand column groups",
  propertyCollapseColumnGroups: "Collapse column groups",
  propertyFitColumns: "Fit columns to content",
  propertyClearSorting: "Clear sorting",
  propertyClearFilters: "Clear filters",
  propertyClearGrouping: "Clear grouping",
  propertyResetColumns: "Reset columns",
  propertyResetGrid: "Reset everything",
  propertyLevels: "Expand to",
  propertyLevel: ({ level }: { level: number }) => `Level ${level}`,
  propertyLevelsCustom: "Custom",
  propertyDensity: "Density",
  propertyDensityCompact: "Compact",
  propertyDensityNormal: "Normal",
  propertyDensityComfortable: "Comfortable",
  propertyFontSize: "Text size",
  propertyFontSizeSmall: "Small",
  propertyFontSizeMedium: "Medium",
  propertyFontSizeLarge: "Large",
  propertyStripes: "Stripes",
  propertyStripesRows: "Rows",
  propertyStripesColumns: "Columns",
  propertyNone: "None",
  propertyBorders: "Cell borders",
  propertyHighlightRow: "Highlight current row",
  propertyWrapText: "Wrap text",
  propertyFillWidth: "Fill the width",
  propertyAnimate: "Animations",
  propertyFilterRow: "Filter row",
  propertyGroupPanel: "Group panel",
  propertyStatusBar: "Status bar",
  propertyRowNumbers: "Row numbers",
  propertyStickyGroups: "Keep open groups in view",
  propertyGrandTotal: "Grand total",
  propertyGrandTotalTop: "Top",
  propertyGrandTotalBottom: "Bottom",
  propertyPivotTotals: "Pivot totals",
  propertyPagination: "Pages",
  propertyPageSize: "Rows per page",
  propertyFrozenColumns: "Frozen columns",
  propertySelectAll: "Select all picks",
  propertySelectAllFiltered: "Matching",
  propertySelectAllEvery: "All",
  propertyNavigation: "Navigate by",
  propertyNavigationCell: "Cell",
  propertyNavigationRow: "Row",
  propertyEditMode: "Edit by",
  propertyEditModeCell: "Cell",
  propertyEditModeRow: "Row",
  propertyEnter: "Enter moves",
  propertyEnterRow: "Next cell",
  propertyEnterColumn: "Down",
  propertyEditorIcons: "Always show editor icons",
  propertyFillHandle: "Fill handle",
  propertyHeaderClick: "Header click",
  propertyHeaderClickSort: "Sorts",
  propertyHeaderClickSelect: "Selects",
  propertyCopyHeaders: "Copy with headers",
  viewsLoading: "Loading views",
  viewsLoadFailed: "Couldn't load your views",
  viewsSaveFailed: "Couldn't save your views",
  viewsRetry: "Retry",
  viewsPanelName: "View name",
  viewsPanelNamePlaceholder: "Name this view…",
  viewsPanelNameTaken: "There is already a view with this name",
  viewsPanelSave: "Save view",
  viewsPanelList: "Saved views",
  viewsPanelOriginal: "Original",
  viewsPanelMakeDefault: ({ view }: { view: string }) =>
    `Make ${view} the default`,
  viewsPanelIsDefault: ({ view }: { view: string }) => `${view} is the default`,
  viewsPanelChanged: "Changed",
  viewsPanelSaveChanges: "Save changes",
  viewsPanelDiscardChanges: "Discard changes",
  viewsPanelRename: ({ view }: { view: string }) => `Rename ${view}`,
  viewsPanelDelete: ({ view }: { view: string }) => `Delete ${view}`,
  viewsPanelConfirmDelete: ({ view }: { view: string }) => `Delete “${view}”?`,
  viewsPanelDeleteAction: "Delete",
  viewsPanelRenameAction: "Rename",
  viewsPanelCancel: "Cancel",
  viewsPanelMove: ({ view }: { view: string }) => `Move ${view}`,
  viewsPanelMoveInstructions:
    "To move a view, focus its drag handle and press space. Use the up and down arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
  viewPickedUp: ({ view, position, count }: ViewPosition) =>
    `Picked up view ${view}, position ${position} of ${count}.`,
  viewOver: ({ view, position, count }: ViewPosition) =>
    `View ${view} is over position ${position} of ${count}.`,
  viewNotOver: ({ view }: { view: string }) =>
    `View ${view} is not over a view.`,
  viewMoved: ({ view, position, count }: ViewPosition) =>
    `View ${view} moved to position ${position} of ${count}.`,
  viewMoveCancelled: ({ view }: { view: string }) =>
    `Moving view ${view} was cancelled.`,
  columnsPanelSearch: "Search columns",
  columnsPanelToggleAll: "All columns",
  columnsPanelToggleGroups: "All column groups",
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
  quickSearch: "Search",
  quickSearchPlaceholder: "Search…",
  columnFilter: ({ column }: { column: string }) => `Filter ${column}`,
  columnFilterFiltered: ({ column }: { column: string }) =>
    `Filter ${column} (filtered)`,
  conditionFilterCondition: "Condition",
  conditionFilterValue: "Value",
  conditionFilterPlaceholder: ({
    column,
    condition,
  }: {
    column: string
    condition: string
  }) => `${column} ${condition.toLocaleLowerCase()}…`,
  conditionFilterFrom: "From",
  conditionFilterTo: "To",
  conditionFilterSecond: ({ label }: { label: string }) =>
    `Second ${label.toLocaleLowerCase()}`,
  conditionFilterJoin: "Join conditions",
  conditionFilterAnd: "AND",
  conditionFilterOr: "OR",
  conditionFilterClear: "Clear",
  filterConditionContains: "Contains",
  filterConditionNotContains: "Doesn't contain",
  filterConditionEquals: "Equals",
  filterConditionNotEqual: "Doesn't equal",
  filterConditionStartsWith: "Starts with",
  filterConditionEndsWith: "Ends with",
  filterConditionBlank: "Empty",
  filterConditionNotBlank: "Not empty",
  filterConditionLessThan: "Less than",
  filterConditionLessThanOrEqual: "Less than or equal",
  filterConditionGreaterThan: "Greater than",
  filterConditionGreaterThanOrEqual: "Greater than or equal",
  filterConditionBetween: "Between",
  filterConditionIsTrue: "Yes",
  filterConditionIsFalse: "No",
  expandColumnGroup: ({ column }: { column: string }) => `Expand ${column}`,
  collapseColumnGroup: ({ column }: { column: string }) => `Collapse ${column}`,
  clearAdvancedFilter: "Clear advanced filter",
  chart: "Chart of the selected cells",
  chartType: "Chart type",
  chartTypeBar: "Bar",
  chartTypeLine: "Line",
  chartTypeArea: "Area",
  chartTypePie: "Pie",
  chartTypeScatter: "Scatter",
  chartEmpty: "Select cells with numbers to chart them",
  chartRange: "Chart range",
  chartClose: "Close chart",
  chartTruncated: ({ shown, count }: { shown: string; count: string }) =>
    `Showing the first ${shown} of ${count} rows`,
  sidePanelPivot: "Pivot",
  pivotPanelMode: "Pivot Mode",
  pivotPanelColumns: "Columns",
  pivotPanelRowGroups: "Row groups",
  pivotPanelColumnLabels: "Column labels",
  pivotPanelValues: "Values",
  pivotPanelAreaEmpty: "Drag columns here",
  pivotPanelDragColumn: ({ column }: { column: string }) => `Drag ${column}`,
  pivotPanelMoveColumn: ({ column, area }: { column: string; area: string }) =>
    `Move ${column} in ${area}`,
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
