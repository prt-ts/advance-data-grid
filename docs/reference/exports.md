# Exports

<!-- Written by scripts/docs.mjs from the source. Run `npm run docs` to update it. -->

Every public export of `@prt-ts/advance-data-grid`, by entry.

## @prt-ts/advance-data-grid

### Components

| Name | What it is |
| --- | --- |
| `<DataGrid>` |  |
| `<DataGridAdvancedFilter>` | The Advanced Filter builder; changes apply as the user edits. |
| `<DataGridAdvancedFilterButton>` | A button, marked while the Advanced Filter filters rows, that opens the builder. |
| `<DataGridBody>` |  |
| `<DataGridCell>` |  |
| `<DataGridCellEditor>` | The editing cell's Cell Editor, with Excel's keys: Enter/Tab save and move, Escape cancels, leaving saves. |
| `<DataGridCellMenu>` | The cell menu: one per grid, opened by right-click, Shift+F10 or the Menu key on a cell. |
| `<DataGridCellMenuItems>` | Renders cell menu items, with a separator between groups. |
| `<DataGridColumnFilter>` | The filter UI a column declares (`filterUI`), else its Set or Condition Filter. |
| `<DataGridColumnMenu>` | The column menu: one per grid, opened from header ⋮ buttons, right-click or the keyboard. |
| `<DataGridColumnMenuButton>` | The header's ⋮ button; rendered by `DataGridHeaderCell` when the column's menu opens from a button. |
| `<DataGridColumnMenuItems>` | Renders column menu items, with a separator between groups. |
| `<DataGridColumnResizeHandle>` |  |
| `<DataGridColumnsPanel>` | Lists every column to search, show or hide, and drag into a new order or into row groups and values. |
| `<DataGridConditionFilter>` | The Condition Filter form for one column; changes apply as the user types. |
| `<DataGridCsvExportMenu>` | Alias of `DataGridExportMenu`. |
| `<DataGridDetailRow>` | The open Detail Row under `row`: one cell across the visible width; `children` replace `renderDetailRow`. |
| `<DataGridDraftActions>` | The Draft's change count with Save and Discard buttons (batch Commit Mode). |
| `<DataGridEmptyState>` |  |
| `<DataGridExportMenu>` |  |
| `<DataGridFilterRow>` | The Filter Row: one compact filter per laid-out column, under the column headers. |
| `<DataGridFilterRowCell>` | One column's Filter Row input, kept in sync with the column's Condition Filter. |
| `<DataGridFiltersPanel>` | Lists the active filters, each with its column's filter UI and a clear button. |
| `<DataGridFind>` | The find bar that Ctrl/Cmd+F opens in the grid: highlights matches and steps through them. |
| `<DataGridFrame>` | One bordered box around the grid and its toolbar, side panel, status bar and page controls. |
| `<DataGridGrandTotalCell>` |  |
| `<DataGridGrandTotalRow>` | The grand-total row: every column's Aggregation over all filtered rows. |
| `<DataGridGroupPanel>` | The bar where column headers are dropped to set up Row Grouping. Render it in `DataGridRoot`'s `toolbar`. |
| `<DataGridHeader>` |  |
| `<DataGridHeaderCell>` |  |
| `<DataGridHeaderFilter>` | The header's filter button, marked while the column is filtered, and its popup. |
| `<DataGridHistoryActions>` | Undo and Redo buttons for the Grid's Edit Transactions. |
| `<DataGridPagination>` | Page controls for `enablePagination`, or `serverPaging` with a Data Source. |
| `<DataGridPivotPanel>` | Builds a pivot: drag columns into row groups, column labels and values, and pick each value's Aggregation. |
| `<DataGridQuickSearch>` | A search box that filters rows across every searchable column. |
| `<DataGridRoot>` |  |
| `<DataGridRow>` |  |
| `<DataGridRowCheckbox>` |  |
| `<DataGridRowDragHandle>` | Renders nothing for pinned rows, which keep their place. |
| `<DataGridRowEditActions>` | Save row and Cancel buttons for the row being edited, with the reason a save was blocked (Row Editing Mode). |
| `<DataGridRowExpander>` | Indents content by the row's depth and toggles the row's expanded state. |
| `<DataGridRowsError>` | Stands in for a block of Server Row Model rows that failed to load, with a retry. |
| `<DataGridSelectAllCheckbox>` |  |
| `<DataGridSetFilter>` | The Set Filter for one column: tick the values to keep; changes apply at once. |
| `<DataGridSidePanel>` | Panels beside the Grid (columns, filters and your own), opened from a strip of buttons. |
| `<DataGridSkeletonCell>` |  |
| `<DataGridSkeletonRow>` |  |
| `<DataGridStatusBar>` | The number of rows, and count, sum, average, min and max of the cells in the Cell Ranges. |
| `<DataGridToolbar>` | A row of grid controls (quick search, export, Draft actions) above the grid; put it first in `<DataGridFrame>`. |
| `<Sparkline>` | A small trend chart drawn with plain SVG; it stretches to its container's width. |

### Functions and values

| Name | What it is |
| --- | --- |
| `advancedFilterFeature` |  |
| `aggregationFeature` |  |
| `applyEditDraftToRows(rows, draft, getRowId)` | Writes the saved values and the Draft over `data`; any accessor reads them through `row.getValue`. |
| `applyEditTransactionToRows(rows, transaction, getRowId)` | Writes each change into a copy of its row, by column id (fits `accessorKey` columns). |
| `applyRowMove(data, move)` | Returns a copy of `data` with the moved row in its new place. |
| `builtInAggregationFns` |  |
| `builtInCellEditors` | Cell Editors a column or data type can name in `cellEditor`. |
| `builtInDataTypes` |  |
| `builtInFilterTypes` |  |
| `cellEditingFeature` |  |
| `cellFlashFeature` |  |
| `cellFormulaFeature` |  |
| `cellMenuFeature` |  |
| `cellRangeFeature` |  |
| `checkboxCellEditor` | A checkbox shown in the cell; Space or a click toggles it without opening an editor. |
| `clientPagingFeature` |  |
| `clipboardFeature` |  |
| `colourCellEditor` | Hex colour input with a swatch that opens the browser's colour picker. |
| `columnDataTypeFeature` |  |
| `columnFilterUIFeature` |  |
| `columnGroupFeature` |  |
| `columnMenuFeature` |  |
| `columnReorderingFeature` |  |
| `columnTextWrapFeature` |  |
| `compileAdvancedFilter(model, resolveColumn)` | A row matcher for the model, or `null` when nothing is filtered; incomplete parts are ignored. |
| `conditionFilterFeature` |  |
| `constructAggregationFn(definition)` | Creates a typed context-based aggregation definition for a column or aggregation-function registry. |
| `createAdvancedFilteredRowModel()` | Stock column filters and Quick Search, then the Advanced Filter: a row must pass all of them. |
| `createAdvancedFilterGroup(join, children)` |  |
| `createAggregatedGroupedRowModel()` | The stock grouped row model, recomputing Group Row Aggregations when the chosen Aggregations or the registry change. |
| `createAsyncPickerCellEditor(options)` | A search-as-you-type picker that loads its options, e.g. from a server. |
| `createClientPagedRowModel()` | The page of rows shown, or every row when paging is off. |
| `createDataGridColumnHelper()` |  |
| `createInMemoryDataSource(rows, options)` | A Data Source over an array that sorts, filters and pages like a server. For tests and demos. |
| `createPivotGroupedRowModel(createModel)` | The grouped row model in Pivot Mode: Group Rows only, or one total row when nothing is grouped. |
| `createRatingCellEditor(options)` | Stars from 0 to `max`: arrows, Home/End and digits set the rating, a click on a star saves it. |
| `createRowDragColumn()` | The drag handle column; the ready-made grid adds it when `enableRowDragging` is set. |
| `createRowSelectionColumn()` |  |
| `createServerCoreRowModel(clientRowModel)` | Core row model that builds the loaded rows of a Server Row Model, or defers to `clientRowModel`. |
| `createTreeDataCoreRowModel()` | Core row model that also builds Tree Data from `getDataPath`. |
| `currencyCellEditor` | Amount input in the user's locale with the currency's decimals ("1234,50" in de-DE); accepts the symbol or code. |
| `dataGridFeatures` |  |
| `dateCellEditor` | Date typed in the user's locale or picked from a calendar. |
| `dateTimeCellEditor` | Date and time typed in the user's locale; the calendar picks the day. |
| `defaultAggregationOptions` | Aggregations offered in the column menu when the data type lists none. |
| `defaultCellFlashDuration` |  |
| `defaultDataGridText` |  |
| `densityFeature` |  |
| `densityMetrics` |  |
| `detailRowFeature` |  |
| `downloadCsv(grid, options)` |  |
| `editDraftFeature` |  |
| `editHistoryFeature` |  |
| `emptyEditDraft` |  |
| `exportToCsv(grid, options)` |  |
| `fillHandleFeature` |  |
| `filterRowFeature` |  |
| `findFeature` |  |
| `fitColumnsToContent(grid, columns)` | Sizes columns to their rendered content; columns not currently rendered keep their size. |
| `fitColumnToContent(grid, column)` |  |
| `formatColumnValue(column, row, value)` | The text a column shows for a value, as `cell.getFormattedValue()` gives it. |
| `functionalUpdate(updater, input)` | Applies a TanStack updater to a value. If the updater is a function it is called with the previous value; otherwise the updater value is returned directly. |
| `getActiveAdvancedFilter(model, resolveColumn)` | The model without incomplete conditions, unknown columns and empty groups; `null` when nothing is left. |
| `getConditionLabel(definition, text)` | The condition's label in the grid's language. |
| `getExportColumns(grid, options)` |  |
| `getExportHeaderLabel(column)` |  |
| `getExportHeaderRows(columns, options)` |  |
| `getExportRows(grid, scope)` |  |
| `getExportTable(grid, options)` | Rows, columns and header rows chosen by the options; shared by CSV and Excel export. |
| `getExportValue(row, column, values)` |  |
| `gridDirectionFeature` |  |
| `gridLayoutFeature` |  |
| `gridTextFeature` |  |
| `isAdvancedFilterModel(value)` |  |
| `isColumnFilterActive(column, value)` | Whether a column filter value would filter anything. |
| `isConditionComplete(filterType, condition)` | A condition counts once its type is known and every operand it needs is filled in. |
| `isConditionFilterModel(value)` |  |
| `isMultiSortModifierEvent(event, modifier)` |  |
| `isSetFilterModel(value)` |  |
| `keyboardNavigationFeature` |  |
| `loadingSkeletonFeature` |  |
| `longTextCellEditor` | Multi-line text in a popup; Alt+Enter adds a line. |
| `matchesConditionFilter(model, filterType, value)` | Whether a cell value passes a Condition Filter. Incomplete conditions are ignored. |
| `matchesSetFilter(model, uniqueValues)` | Whether any of a row's values is kept by the model. |
| `moveGroupingColumn(grouping, columnId, index)` |  |
| `multiSelectCellEditor` | Ticks any number of values from the column's `editorOptions`; saves them as an array. |
| `multiSortModifierFeature` |  |
| `numberCellEditor` | Number input that reads and shows the user's locale ("1234,5" in de-DE). |
| `parseClipboardText(text)` | Splits tab-separated text the way Excel writes it: quoted fields may hold tabs, newlines and `""`. |
| `parseLocaleCurrency(text, locale, currency)` | Reads an amount typed with or without the currency's symbol or code ("1.234,5 €" in de-DE). |
| `parseLocaleDate(text, locale)` | Reads a date typed in the locale's order ("12/22/2026" in en-US, "22.12.2026" in de-DE) or ISO; `null` when empty, `undefined` when invalid. |
| `parseLocaleDateTime(text, locale)` | Reads a date and time typed in the locale's style ("12/22/2026, 2:30 PM"); a date alone is midnight. |
| `parseLocaleNumber(text, locale)` | Reads a number typed in the locale's style ("1.234,5" in de-DE); `null` when empty, `undefined` when invalid. |
| `parseLocalePercent(text, locale)` | Reads a percentage: "25%" is 0.25, a bare number is taken as it is (like pasting into Excel). |
| `parseLocaleTime(text, locale)` | Reads a time typed in the locale's style into "HH:mm" text; `null` when empty, `undefined` when invalid. |
| `percentCellEditor` | Edits the percentage the cell shows: 0.25 reads "25" and typing "12,5" (de-DE) saves 0.125. |
| `pivotModeFeature` |  |
| `pivotTotalRowId` |  |
| `quickSearchFeature` |  |
| `quickSearchFilterFn(row, columnId, filterValue, addMeta)` | Keeps rows where a searchable column's displayed value contains the search text. |
| `ratingCellEditor` | Five stars; see `createRatingCellEditor` for another count. |
| `restoreColumnEntryList(saved, options)` | Restores a list of `{ id, ... }` entries keyed by column id. |
| `restoreColumnIdList(saved, options)` | Restores `string[]` of column ids. |
| `restoreColumnRecord(saved, options)` | Restores a record keyed by column id. |
| `rowDragColumnId` |  |
| `rowDraggingFeature` |  |
| `rowEditingFeature` |  |
| `rowGroupingFeature` |  |
| `rowSelectAllFeature` |  |
| `rowSelectionColumnId` |  |
| `selectCellEditor` | Picks one value from the column's `editorOptions`. |
| `serverPagingFeature` | Points the stock page APIs (`getPageCount`, `getCanNextPage`, ...) at the Data Source's total in page-number mode. |
| `serverRowModelFeature` |  |
| `setFilterFeature` |  |
| `sparklineCell(options)` | A column `cell` renderer that draws the cell's array of numbers as a sparkline. |
| `summarizeSparkline(values, options)` | Text summary of a numeric series, e.g. "Trend of 3 values from 0 to 10, low 0, high 10". |
| `switchCellEditor` | A switch shown in the cell; Space or a click toggles it without opening an editor. |
| `tagsCellEditor` | Free-text tags saved as an array of strings: Enter adds one, Backspace removes one. |
| `textCellEditor` | One-line text input. |
| `timeCellEditor` | Time of day typed in the user's locale or picked from half-hour slots. |
| `toSetFilterValue(value)` | The Set Filter value a cell value counts as. |
| `treeDataFeature` |  |
| `useCellFlash(cell, ref)` | Flashes the element's background when the cell's value changes; holds without fading under reduced motion. |
| `useDataGrid(options, selector)` |  |
| `useDataGridVirtualizer(grid, options)` |  |
| `writeClipboardData(data)` | Writes copied cells to the system clipboard (plain text and HTML where the browser allows). |

<details>
<summary>Types (317)</summary>

| Name | What it is |
| --- | --- |
| `AdvancedFilterColumnResolver` | Gives a column's filter type, or undefined when the column can't be filtered. |
| `AdvancedFilterCondition` | One condition on one column, e.g. Stock greater than 10. |
| `AdvancedFilterGroup` | Conditions and nested groups joined by AND or OR. |
| `AdvancedFilterMatcher` | Whether a row passes; reads cell values through `getValue`. |
| `AdvancedFilterModel` | The Advanced Filter as stored in `advancedFilter` state: a root group. Plain JSON. |
| `AdvancedFilterNode` |  |
| `AggregationContext` | Values and table objects available while one aggregation is evaluated. |
| `AggregationFnRegistry` |  |
| `AggregationMergeContext` | Additional values available when merging nested grouped results. |
| `AsyncPickerCellEditorOptions` |  |
| `AsyncPickerLoadContext` |  |
| `BuiltInAggregationFn` |  |
| `BuiltInDataType` |  |
| `BuiltInFilterType` |  |
| `Cell_CellEditing` |  |
| `Cell_CellFormula` |  |
| `Cell_CellMenu` |  |
| `Cell_DetailRow` |  |
| `Cell_EditDraft` |  |
| `Cell_Find` |  |
| `Cell_TreeData` |  |
| `CellChange` |  |
| `CellEditMove` | Where the Focused Cell goes after a save, like Enter/Shift+Enter/Tab/Shift+Tab in Excel. |
| `CellEditor` |  |
| `CellEditorOption` | A choice for the select and multi-select Cell Editors: a value, or a value with its label. |
| `CellEditorProps` |  |
| `CellEditorSaveOptions` |  |
| `CellFormatContext` |  |
| `CellMenuContext` |  |
| `CellMenuItem` | A cell menu item: the same shape as a column menu item. |
| `CellMenuItemProvider` | A feature adds cell menu items by defining `getCellMenuItems` next to its TanStack hooks. |
| `CellRangeSummary` | Count, sum, average, min and max of the cells in the Cell Ranges. |
| `CellSelectionBounds` | A range resolved into inclusive display-order indexes. Ranges whose corners no longer resolve are omitted rather than clamped, so a range with a filtered-out corner contributes nothing while remaining in state. |
| `CellSelectionRange` | A single rectangular cell selection, stored as its two defining corners. The `anchor` corner stays put while the `focus` corner moves during a shift-extend or a drag, so the pair carries strictly more information than a normalized min/max rectangle would. Corners are stored as flat row and column ids rather than nested objects or a packed `rowId_columnId` key, because `getRowId` is user-supplied and may return ids containing any separator. |
| `CellSelectionState` | Ordered range operations that produce the final selection. The last entry is the active operation that shift-extend and drag operate on. A bare array, matching `SortingState` and `ColumnFiltersState`. Drag session state deliberately lives outside this slice as non-reactive instance data, so nothing here is transient and the whole slice is safe to persist. |
| `CellValidationContext` |  |
| `CellValidationIssue` | A Draft cell that can't be saved yet. |
| `CellValidationResult` | An error message, or nothing when the value is valid. |
| `CellValidator` | Checks a cell's new value; return a Promise for an async check. |
| `ClipboardData` | What a copy or cut puts on the clipboard. |
| `Column_AdvancedFilter` |  |
| `Column_Aggregation` |  |
| `Column_CellEditing` |  |
| `Column_CellFormula` |  |
| `Column_CellRange` |  |
| `Column_ColumnFilterUI` |  |
| `Column_ColumnGroup` |  |
| `Column_ColumnMenu` |  |
| `Column_ColumnReordering` |  |
| `Column_ColumnTextWrap` |  |
| `Column_ConditionFilter` |  |
| `Column_FilterRow` |  |
| `Column_PivotMode` |  |
| `Column_SetFilter` |  |
| `ColumnAggregationState` | The column's Aggregation chosen in the UI, by column id; `null` turns it off. |
| `ColumnDef_AdvancedFilter` |  |
| `ColumnDef_Aggregation` |  |
| `ColumnDef_CellEditing` |  |
| `ColumnDef_CellFlash` |  |
| `ColumnDef_CellFormula` |  |
| `ColumnDef_ColumnDataType` |  |
| `ColumnDef_ColumnFilterUI` |  |
| `ColumnDef_ColumnGroup` |  |
| `ColumnDef_ColumnMenu` |  |
| `ColumnDef_ColumnReordering` |  |
| `ColumnDef_ColumnTextWrap` |  |
| `ColumnDef_ConditionFilter` |  |
| `ColumnDef_EditDraft` |  |
| `ColumnDef_FilterRow` |  |
| `ColumnDef_LoadingSkeleton` |  |
| `ColumnDef_PivotMode` |  |
| `ColumnDef_SetFilter` |  |
| `ColumnFilter` |  |
| `ColumnFiltersState` |  |
| `ColumnFilterUIContext` |  |
| `ColumnGroupShow` |  |
| `ColumnMenuContext` |  |
| `ColumnMenuItem` |  |
| `ColumnMenuItemProvider` | A feature adds column menu items by defining `getColumnMenuItems` next to its TanStack hooks. |
| `ColumnMenuTrigger` | Where a header's column menu opens from. |
| `ColumnOrderState` |  |
| `ColumnSelectMode` | What selecting a column does to the Cell Ranges: take their place, stretch the last one, or add to (or remove from) them. |
| `ColumnSort` |  |
| `ColumnVisibilityState` |  |
| `CommitMode` | When Edit Transactions are saved: right after each one, or together when the Draft is saved. |
| `ConditionDefinition` |  |
| `ConditionFilterModel` | A Condition Filter as stored in `columnFilters` state. Plain JSON. |
| `CopyOptions` |  |
| `CsvDownloadOptions` |  |
| `CsvExportOptions` |  |
| `DataGridAdvancedFilterButtonProps` |  |
| `DataGridAdvancedFilterProps` |  |
| `DataGridAggregationFn` | An Aggregation: TanStack's `aggregate` (and optional `merge` of subgroup results) plus how the grid shows it. |
| `DataGridBodyProps` |  |
| `DataGridCellEditorProps` |  |
| `DataGridCellMenuContext` |  |
| `DataGridCellMenuProps` |  |
| `DataGridCellProps` |  |
| `DataGridChartComponent` | A chart of Cell Ranges, e.g. `DataGridChart` from the `/charts` entry. |
| `DataGridColumnDef` |  |
| `DataGridColumnFilterProps` |  |
| `DataGridColumnMenuButtonProps` |  |
| `DataGridColumnMenuContext` |  |
| `DataGridColumnMenuItemsProps` |  |
| `DataGridColumnMenuProps` |  |
| `DataGridColumnResizeHandleProps` |  |
| `DataGridColumnsPanelProps` |  |
| `DataGridConditionFilterProps` |  |
| `DataGridCsvExportMenuProps` |  |
| `DataGridDataSource` | Supplies rows for a Server Row Model. Keep it stable (module scope or `useMemo`): a new one clears the cache. |
| `DataGridDataType` |  |
| `DataGridDensity` |  |
| `DataGridDetailRowProps` |  |
| `DataGridDirection` |  |
| `DataGridDraftActionsProps` |  |
| `DataGridEmptyReason` |  |
| `DataGridEmptyStateContext` |  |
| `DataGridEmptyStateProps` |  |
| `DataGridExcelExport` | Writes an Excel file for a row scope, e.g. `downloadExcel` from the `/excel` entry. |
| `DataGridExportMenuProps` |  |
| `DataGridFeatures` |  |
| `DataGridFilterKind` | The built-in filter a column's header opens. |
| `DataGridFilterRowCellProps` |  |
| `DataGridFilterRowProps` |  |
| `DataGridFiltersPanelProps` |  |
| `DataGridFindProps` |  |
| `DataGridFormulaError` | A formula's error, such as `#DIV/0!`. |
| `DataGridFormulaResult` |  |
| `DataGridFormulas` | Evaluates the Grid's formulas; `createGridFormulas()` from the `formulas` entry makes one. |
| `DataGridGrandTotalCellProps` |  |
| `DataGridGrandTotalRowProps` |  |
| `DataGridGroupPanelProps` |  |
| `DataGridHeaderCellProps` |  |
| `DataGridHeaderFilterProps` |  |
| `DataGridHeaderProps` |  |
| `DataGridHistoryActionsProps` |  |
| `DataGridInstance` |  |
| `DataGridLayout` | A saved Grid layout: plain JSON, keyed by state slice. Capabilities add their own keys. |
| `DataGridOptions` |  |
| `DataGridPaginationProps` |  |
| `DataGridPivotPanelProps` |  |
| `DataGridPivotResultColumn` | A pivot result column a Data Source returns with its rows. |
| `DataGridProps` |  |
| `DataGridQuickSearchProps` |  |
| `DataGridRootProps` |  |
| `DataGridRowCheckboxProps` |  |
| `DataGridRowDragHandleProps` |  |
| `DataGridRowEditActionsProps` |  |
| `DataGridRowExpanderProps` |  |
| `DataGridRowHeight` | A fixed height, a height per row, or `"auto"` to measure each row's content. |
| `DataGridRowMove` | A row move made by the user; indexes are positions in the host's data (`row.index`). |
| `DataGridRowProps` |  |
| `DataGridRowsErrorProps` |  |
| `DataGridRowsRequest` | What the Grid asks a Data Source for: a row range plus the current sort, filters, Quick Search and Advanced Filter. |
| `DataGridRowsResult` |  |
| `DataGridSaveFailure` | A cell the Data Source did not save, with the message to show on it. |
| `DataGridSaveRequest` |  |
| `DataGridSaveResult` |  |
| `DataGridSelectAllCheckboxProps` |  |
| `DataGridServerRowState` | Where a row of a Server Row Model is: loaded, on its way, or in a block that failed. |
| `DataGridSetFilterProps` |  |
| `DataGridSetFilterValue` | A Set Filter value from a Data Source, alone or with its label and row count. |
| `DataGridSetFilterValuesRequest` | What the Grid asks a Data Source for to fill a column's Set Filter. |
| `DataGridSetFilterValuesState` | Where a Set Filter's values are: ready, on their way from the Data Source, or failed. |
| `DataGridSidePanelContext` |  |
| `DataGridSidePanelDefinition` |  |
| `DataGridSidePanelItem` | The built-in panels by name ("pivot" is not in the defaults), or a custom panel. |
| `DataGridSidePanelProps` |  |
| `DataGridSkeletonCellProps` |  |
| `DataGridSkeletonKind` | The kind of content a Loading Skeleton cell imitates. |
| `DataGridSkeletonRowProps` |  |
| `DataGridState` |  |
| `DataGridStatusBarProps` |  |
| `DataGridText` |  |
| `DataGridVirtualizer` |  |
| `DataGridVirtualizerOptions` |  |
| `DataTypeDefinition` |  |
| `DataTypeFormatContext` |  |
| `DataTypeRegistry` |  |
| `DensityMetrics` |  |
| `DetailRowContext` |  |
| `EditDraftState` |  |
| `EditHistoryAction` |  |
| `EditHistoryKeyEvent` |  |
| `EditHistoryState` | Edit Transactions that undo and redo can move, newest last. |
| `EditingCellState` | The cell whose Cell Editor is open. `startKey` is the typed character that started it. |
| `EditingRowState` |  |
| `EditMode` | `cell` edits one cell at a time; `row` opens every editable cell of the row and saves the row at once. |
| `EditOwnership` | Who owns the rows: the host (`controlled`) or the Grid, which keeps a Draft over `data` (`uncontrolled`). |
| `EditSource` | What made an Edit Transaction. |
| `EditTransaction` | Every value change from one user action. |
| `ExpandedState` |  |
| `ExportHeaderCell` | One cell of a header row. Column Groups span the exported columns below them. |
| `ExportOptions` |  |
| `ExportRowScope` | `"all"`: every row, including rows hidden by filters or collapsed parents, in data order; `"visible"`: the rows the user can scroll to, in display order (top pinned, centre, bottom pinned); `"selected"`: the selected rows. |
| `ExportTable` |  |
| `ExportValue` |  |
| `FillDirection` |  |
| `FillHandleCell` |  |
| `FillKeyEvent` |  |
| `FilterCondition` |  |
| `FilterJoin` |  |
| `FilterOperand` |  |
| `FilterTypeDefinition` |  |
| `FilterTypeRegistry` |  |
| `FindMatch` |  |
| `FindState` |  |
| `FocusKeyEvent` |  |
| `FocusMove` | Where a key press moves the Focused Cell. `data*` moves jump like Excel's Ctrl+arrow. |
| `FocusMoveOptions` |  |
| `FocusPosition` |  |
| `FormatOptions` |  |
| `GrandTotalRowPosition` |  |
| `GridCell` |  |
| `GridCellEditor` |  |
| `GridCellEditorProps` | Props of a Cell Editor for this Grid's rows. |
| `GridColumn` |  |
| `GridHeader` |  |
| `GridRow` |  |
| `GroupingState` |  |
| `InMemoryDataSourceOptions` |  |
| `LayoutStateContext` |  |
| `LayoutStateEntry` |  |
| `LayoutStateProvider` | A feature adds state slices to the saved layout by defining `layoutState` next to its TanStack hooks. |
| `MultiSortModifier` | Which key held while sorting adds a column to the sort. `"ctrl"` is Ctrl or Cmd. |
| `PaginationState` |  |
| `PasteRejection` | A pasted cell that kept its value: its text didn't convert, or the cell can't be edited. |
| `PasteResult` |  |
| `PivotResult` | What a pivot result column shows. |
| `PivotState` | Pivot Mode settings: row groups stay in `grouping`. Plain JSON. |
| `RatingCellEditorOptions` |  |
| `Row_DetailRow` |  |
| `Row_RowDragging` |  |
| `Row_RowEditing` |  |
| `Row_RowGrouping` |  |
| `RowPinningPosition` |  |
| `RowPinningState` |  |
| `RowSelectAllCheckedState` |  |
| `RowSelectAllScope` | `"all"`: every row; `"filtered"`: every row matching the current filters. |
| `RowSelectAllState` | The select-all the user last chose, or `null` when rows were picked one by one. |
| `RowSelectionModel` | The selection as a consumer sends it to a server: ids, or a scope minus exclusions. |
| `RowSelectionState` |  |
| `RowValidationContext` |  |
| `RowValidator` | Checks a whole row (with its Draft values) before it is saved; return an error message to block the save. |
| `SetFilterEntry` | One entry in a Set Filter list. |
| `SetFilterModel` | A Set Filter as stored in `columnFilters` state: the values to keep. Plain JSON. |
| `SetFilterValue` | One value in a Set Filter; blank cells are `null`, dates are ISO strings. |
| `SkeletonCellContext` |  |
| `SortingState` |  |
| `SparklineCellOptions` |  |
| `SparklineProps` |  |
| `SparklineType` |  |
| `SparklineValue` |  |
| `Table_AdvancedFilter` |  |
| `Table_Aggregation` |  |
| `Table_CellEditing` |  |
| `Table_CellFormula` |  |
| `Table_CellRange` |  |
| `Table_ClientPaging` |  |
| `Table_Clipboard` |  |
| `Table_ColumnReordering` |  |
| `Table_ConditionFilter` |  |
| `Table_DetailRow` |  |
| `Table_EditDraft` |  |
| `Table_EditHistory` |  |
| `Table_FillHandle` |  |
| `Table_FilterRow` |  |
| `Table_Find` |  |
| `Table_GridLayout` |  |
| `Table_KeyboardNavigation` |  |
| `Table_PivotMode` |  |
| `Table_RowDragging` |  |
| `Table_RowEditing` |  |
| `Table_RowGrouping` |  |
| `Table_RowSelectAll` |  |
| `Table_ServerRowModel` |  |
| `Table_SetFilter` |  |
| `Table_TreeData` |  |
| `TableOptions_AdvancedFilter` |  |
| `TableOptions_Aggregation` |  |
| `TableOptions_CellEditing` |  |
| `TableOptions_CellFormula` |  |
| `TableOptions_CellMenu` |  |
| `TableOptions_CellRange` |  |
| `TableOptions_ClientPaging` |  |
| `TableOptions_Clipboard` |  |
| `TableOptions_ColumnDataType` |  |
| `TableOptions_ColumnMenu` |  |
| `TableOptions_ColumnReordering` |  |
| `TableOptions_ConditionFilter` |  |
| `TableOptions_Density` |  |
| `TableOptions_DetailRow` |  |
| `TableOptions_EditDraft` |  |
| `TableOptions_EditHistory` |  |
| `TableOptions_FillHandle` |  |
| `TableOptions_FilterRow` |  |
| `TableOptions_Find` |  |
| `TableOptions_GridDirection` |  |
| `TableOptions_GridLayout` |  |
| `TableOptions_GridText` |  |
| `TableOptions_LoadingSkeleton` |  |
| `TableOptions_MultiSortModifier` |  |
| `TableOptions_PivotMode` |  |
| `TableOptions_RowDragging` |  |
| `TableOptions_RowEditing` |  |
| `TableOptions_RowSelectAll` |  |
| `TableOptions_ServerRowModel` |  |
| `TableOptions_TreeData` |  |
| `TableState_AdvancedFilter` |  |
| `TableState_Aggregation` |  |
| `TableState_EditDraft` |  |
| `TableState_EditHistory` |  |
| `TableState_FillHandle` |  |
| `TableState_PivotMode` |  |
| `TableState_RowEditing` |  |
| `TableState_RowSelectAll` |  |
| `Updater` |  |

</details>

## @prt-ts/advance-data-grid/excel

### Functions and values

| Name | What it is |
| --- | --- |
| `createExcelWorkbook(grid, options)` | Builds an ExcelJS workbook from the grid; add sheets or styles before writing it. |
| `downloadExcel(grid, options)` |  |
| `excelDateFormat(locale, options)` | The Excel date format that shows dates the way `Intl.DateTimeFormat` would. |
| `excelNumberFormat(value, locale, options)` | The Excel number format that shows `value` the way `Intl.NumberFormat` would. |
| `exportToExcel(grid, options)` | The grid as .xlsx file bytes. |

<details>
<summary>Types (2)</summary>

| Name | What it is |
| --- | --- |
| `ExcelDownloadOptions` |  |
| `ExcelExportOptions` |  |

</details>

## @prt-ts/advance-data-grid/charts

### Components

| Name | What it is |
| --- | --- |
| `<DataGridChart>` | Charts the selected Cell Range: categories from its text column, one series per number column. |

### Functions and values

| Name | What it is |
| --- | --- |
| `chartColor(index)` | The shadcn chart token for the series or slice at `index`. |
| `dataGridChartTypes` |  |
| `getCellRangeChartData(grid, options)` | Splits the Cell Ranges into a category column and number series, one point per row. |

<details>
<summary>Types (7)</summary>

| Name | What it is |
| --- | --- |
| `CellRangeChartColumn` |  |
| `CellRangeChartData` |  |
| `CellRangeChartOptions` |  |
| `CellRangeChartPoint` |  |
| `CellRangeChartSeries` |  |
| `DataGridChartProps` |  |
| `DataGridChartType` |  |

</details>

## @prt-ts/advance-data-grid/formulas

### Functions and values

| Name | What it is |
| --- | --- |
| `createFormulaEngine(options)` |  |
| `createGridFormulas(options)` | Formulas for a Grid: pass the result as the `formulas` option and set `enableFormulas` on columns. |
| `FormulaError` |  |
| `isFormula(input)` |  |
| `isFormulaError(value)` |  |

<details>
<summary>Types (9)</summary>

| Name | What it is |
| --- | --- |
| `CellInput` |  |
| `FormulaArgument` |  |
| `FormulaEngine` |  |
| `FormulaEngineOptions` |  |
| `FormulaErrorCode` |  |
| `FormulaFunction` |  |
| `FormulaRange` |  |
| `FormulaValue` |  |
| `GridFormulasOptions` |  |

</details>

## @prt-ts/advance-data-grid/wrangler

### Components

| Name | What it is |
| --- | --- |
| `<DataWrangler>` | Explores and cleans tabular data, step by step: statistics per column, operations with a preview of what they change, a list of steps that can be edited, and pandas code that does the same. |

### Functions and values

| Name | What it is |
| --- | --- |
| `applyWranglerSteps(data, steps, options)` | Cleans rows with saved steps, without any UI. Throws a `WranglerError` when a step fails. |
| `builtInWranglerOperations` | The operations `<DataWrangler>` offers when `operations` is omitted, in the order they are listed. |
| `createWranglerTable(data, columns)` |  |
| `defaultWranglerText` | Every text of `<DataWrangler>` except operations, which carry their own labels. |
| `diffWranglerTables(before, after)` |  |
| `parseCsv(text, options)` | Reads CSV text with a header row into `data` and `columns` for `<DataWrangler>`. Like pandas' `read_csv`, empty fields are missing and dates stay text until you change the column's type. |
| `profileWranglerColumn(column)` | Cached per values array, so a step only costs the columns it changed. |
| `profileWranglerTable(table)` |  |
| `runWranglerSteps(table, steps, operations)` | Runs the steps in order and stops at the first that fails. Unchanged steps are not run again. |
| `useDataWrangler(options)` | The state behind `<DataWrangler>`, for building your own UI. |
| `wranglerAggregations` |  |
| `wranglerCsv(table, options)` | The table as CSV; text that a spreadsheet would run as a formula is prefixed with `'`, as in the grid's export. |
| `WranglerError` | A problem to show the user, such as a column that no longer exists. |
| `wranglerPandasCode(results)` | A pandas `clean_data` function that does what the steps do. Failed and skipped steps are left out. |
| `wranglerRecords(table)` | The table as plain row objects. |

<details>
<summary>Types (25)</summary>

| Name | What it is |
| --- | --- |
| `DataWranglerInstance` |  |
| `DataWranglerOptions` |  |
| `DataWranglerProps` |  |
| `WranglerAggregation` |  |
| `WranglerChange` |  |
| `WranglerColumn` | One column of a Wrangler Table. Missing values are always `null`. |
| `WranglerColumnInput` |  |
| `WranglerColumnProfile` | Statistics over one column. Numbers match pandas' `describe()`. |
| `WranglerColumnType` |  |
| `WranglerDiff` | What an operation did, with removed columns and rows kept in their old places. |
| `WranglerDiffColumn` |  |
| `WranglerDiffRow` | Where a row sits in each table; -1 when it isn't there. |
| `WranglerDraft` | An operation being set up: a new step, or a change to the step `stepId`. |
| `WranglerHistogramBin` |  |
| `WranglerOperation` | Something the user can do to the data. Register your own through the `operations` prop. |
| `WranglerOption` |  |
| `WranglerParam` | One field of an operation's form. |
| `WranglerParams` |  |
| `WranglerRecord` |  |
| `WranglerStep` | One applied operation. Plain data, so a list of steps survives JSON. |
| `WranglerStepResult` |  |
| `WranglerTable` | The rows being cleaned, stored by column. Operations return a new table and share the columns they don't touch. |
| `WranglerTableProfile` |  |
| `WranglerText` |  |
| `WranglerValueCount` |  |

</details>

## @prt-ts/advance-data-grid/headless

This entry has the hooks, functions and types without any components. Most are also in the main entry. These are only here:


