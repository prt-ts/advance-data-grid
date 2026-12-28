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
| `<DataGridCellEditor>` | The editing cell's Cell Editor, in the cell or in a popup under it. |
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
| `<DataGridPropertiesPanel>` | Lets users change how the Grid looks and works: density, stripes, totals, expand all and more. |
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
| `<DataGridTitle>` | A Grid's title and description. Put it first in `<DataGridToolbar>`. |
| `<DataGridToolbar>` | A row of grid controls (quick search, export, Draft actions) above the grid; put it first in `<DataGridFrame>`. |
| `<DataGridViewsPanel>` | Saves the current layout as a view, and lists the saved views to switch to, reorder, rename and delete. |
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
| `clearRememberedState(key)` | Forgets what Grids with `rememberState` stored on this device: one key's state, or all of it. Call it when the user signs out. Grids on screen, in every tab, stop remembering until they open again. |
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
| `fixedColumnFeature` |  |
| `formatColumnValue(column, row, value)` | The text a column shows for a value, as `cell.getFormattedValue()` gives it. |
| `functionalUpdate(updater, input)` | Applies a TanStack updater to a value. If the updater is a function it is called with the previous value; otherwise the updater value is returned directly. |
| `getActiveAdvancedFilter(model, resolveColumn)` | The model without incomplete conditions, unknown columns and empty groups; `null` when nothing is left. |
| `getConditionLabel(definition, text)` | The condition's label in the grid's language. |
| `getExcelSheet(grid, options)` | The grid as plain worksheet data: values, number formats, widths, merged headers and outline levels. Pass it to any library that writes .xlsx files. |
| `getExportColumns(grid, options)` |  |
| `getExportHeaderLabel(column)` |  |
| `getExportHeaderRows(columns, options)` |  |
| `getExportRows(grid, scope)` |  |
| `getExportTable(grid, options)` | Rows, columns and header rows chosen by the options; shared by CSV and Excel export. |
| `getExportValue(row, column, values)` |  |
| `gridDirectionFeature` |  |
| `gridLayoutFeature` |  |
| `gridPropertiesFeature` |  |
| `gridTextFeature` |  |
| `groupTreeFeature` |  |
| `helpFeature` |  |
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
| `rememberStateFeature` |  |
| `restoreColumnEntryList(saved, options)` | Restores a list of `{ id, ... }` entries keyed by column id. |
| `restoreColumnIdList(saved, options)` | Restores `string[]` of column ids. |
| `restoreColumnRecord(saved, options)` | Restores a record keyed by column id. |
| `rowDragColumnId` |  |
| `rowDraggingFeature` |  |
| `rowEditingFeature` |  |
| `rowGroupingFeature` |  |
| `rowNavigationFeature` | Rows as the thing to focus, click and open; the UI reads the options. |
| `rowNumberColumnId` |  |
| `rowSelectAllFeature` |  |
| `rowSelectionColumnId` |  |
| `savedViewsFeature` |  |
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
| `useDataGrid(hostOptions, selector)` |  |
| `useDataGridVirtualizer(grid, options)` |  |
| `writeClipboardData(data)` | Writes copied cells to the system clipboard (plain text and HTML where the browser allows). |

<details>
<summary>Types (370)</summary>

`AdvancedFilterColumnResolver`, `AdvancedFilterCondition`, `AdvancedFilterGroup`, `AdvancedFilterMatcher`, `AdvancedFilterModel`, `AdvancedFilterNode`, `AggregationContext`, `AggregationFnRegistry`, `AggregationMergeContext`, `AsyncPickerCellEditorOptions`, `AsyncPickerLoadContext`, `BuiltInAggregationFn`, `BuiltInDataType`, `BuiltInFilterType`, `Cell_CellEditing`, `Cell_CellFormula`, `Cell_CellMenu`, `Cell_DetailRow`, `Cell_EditDraft`, `Cell_Find`, `Cell_GroupTree`, `Cell_TreeData`, `CellChange`, `CellEditMove`, `CellEditor`, `CellEditorOption`, `CellEditorProps`, `CellEditorSaveOptions`, `CellFormatContext`, `CellMenuContext`, `CellMenuItem`, `CellMenuItemProvider`, `CellRangeSummary`, `CellSelectionBounds`, `CellSelectionRange`, `CellSelectionState`, `CellValidationContext`, `CellValidationIssue`, `CellValidationResult`, `CellValidator`, `ClipboardData`, `Column_AdvancedFilter`, `Column_Aggregation`, `Column_CellEditing`, `Column_CellFormula`, `Column_CellRange`, `Column_ColumnFilterUI`, `Column_ColumnGroup`, `Column_ColumnMenu`, `Column_ColumnReordering`, `Column_ColumnTextWrap`, `Column_ConditionFilter`, `Column_FilterRow`, `Column_PivotMode`, `Column_SetFilter`, `ColumnAggregationState`, `ColumnDef_AdvancedFilter`, `ColumnDef_Aggregation`, `ColumnDef_CellEditing`, `ColumnDef_CellFlash`, `ColumnDef_CellFormula`, `ColumnDef_ColumnDataType`, `ColumnDef_ColumnFilterUI`, `ColumnDef_ColumnGroup`, `ColumnDef_ColumnMenu`, `ColumnDef_ColumnReordering`, `ColumnDef_ColumnTextWrap`, `ColumnDef_ConditionFilter`, `ColumnDef_EditDraft`, `ColumnDef_FilterRow`, `ColumnDef_FixedColumn`, `ColumnDef_LoadingSkeleton`, `ColumnDef_PivotMode`, `ColumnDef_SetFilter`, `ColumnFilter`, `ColumnFiltersState`, `ColumnFilterUIContext`, `ColumnGroupShow`, `ColumnMenuContext`, `ColumnMenuItem`, `ColumnMenuItemProvider`, `ColumnMenuTrigger`, `ColumnOrderState`, `ColumnSelectMode`, `ColumnSort`, `ColumnVisibilityState`, `CommitMode`, `ConditionDefinition`, `ConditionFilterModel`, `CopyOptions`, `CsvDownloadOptions`, `CsvExportOptions`, `DataGridAdvancedFilterButtonProps`, `DataGridAdvancedFilterProps`, `DataGridAggregationFn`, `DataGridBodyProps`, `DataGridCellEditorProps`, `DataGridCellMenuContext`, `DataGridCellMenuProps`, `DataGridCellProps`, `DataGridChartComponent`, `DataGridColumnDef`, `DataGridColumnFilterProps`, `DataGridColumnMenuButtonProps`, `DataGridColumnMenuContext`, `DataGridColumnMenuItemsProps`, `DataGridColumnMenuProps`, `DataGridColumnResizeHandleProps`, `DataGridColumnsPanelProps`, `DataGridConditionFilterProps`, `DataGridCsvExportMenuProps`, `DataGridDataSource`, `DataGridDataType`, `DataGridDensity`, `DataGridDetailRowProps`, `DataGridDirection`, `DataGridDraftActionsProps`, `DataGridEmptyReason`, `DataGridEmptyStateContext`, `DataGridEmptyStateProps`, `DataGridExcelExport`, `DataGridExportMenuProps`, `DataGridFeatures`, `DataGridFilterKind`, `DataGridFilterRowCellProps`, `DataGridFilterRowProps`, `DataGridFiltersPanelProps`, `DataGridFindProps`, `DataGridFontSize`, `DataGridFormulaError`, `DataGridFormulaResult`, `DataGridFormulas`, `DataGridGrandTotalCellProps`, `DataGridGrandTotalRowProps`, `DataGridGroupPanelProps`, `DataGridHeaderCellProps`, `DataGridHeaderFilterProps`, `DataGridHeaderProps`, `DataGridHelpSection`, `DataGridHelpShortcut`, `DataGridHelpTopic`, `DataGridHistoryActionsProps`, `DataGridInstance`, `DataGridLayout`, `DataGridOptions`, `DataGridPaginationContext`, `DataGridPaginationProps`, `DataGridPaginationTemplate`, `DataGridPivotPanelProps`, `DataGridPivotResultColumn`, `DataGridProperties`, `DataGridPropertiesPanelProps`, `DataGridPropertyItem`, `DataGridPropertyItemsContext`, `DataGridProps`, `DataGridQuickSearchProps`, `DataGridRememberState`, `DataGridRootProps`, `DataGridRowCheckboxProps`, `DataGridRowDragHandleProps`, `DataGridRowEditActionsProps`, `DataGridRowExpanderProps`, `DataGridRowHeight`, `DataGridRowMove`, `DataGridRowProps`, `DataGridRowsErrorProps`, `DataGridRowsRequest`, `DataGridRowsResult`, `DataGridSaveFailure`, `DataGridSaveRequest`, `DataGridSaveResult`, `DataGridSelectAllCheckboxProps`, `DataGridServerRowState`, `DataGridSetFilterProps`, `DataGridSetFilterValue`, `DataGridSetFilterValuesRequest`, `DataGridSetFilterValuesState`, `DataGridSidePanelContext`, `DataGridSidePanelDefinition`, `DataGridSidePanelItem`, `DataGridSidePanelProps`, `DataGridSkeletonCellProps`, `DataGridSkeletonKind`, `DataGridSkeletonRowProps`, `DataGridState`, `DataGridStatusBarContext`, `DataGridStatusBarProps`, `DataGridStatusBarTemplate`, `DataGridText`, `DataGridTitleContent`, `DataGridTitleContext`, `DataGridTitleProps`, `DataGridToolbarContext`, `DataGridToolbarTemplate`, `DataGridView`, `DataGridViews`, `DataGridViewsPanelProps`, `DataGridViewsSaveState`, `DataGridViewsState`, `DataGridVirtualizer`, `DataGridVirtualizerOptions`, `DataTypeDefinition`, `DataTypeFormatContext`, `DataTypeRegistry`, `DensityMetrics`, `DetailRowContext`, `EditDraftState`, `EditHistoryAction`, `EditHistoryKeyEvent`, `EditHistoryState`, `EditingCellState`, `EditingRowState`, `EditMode`, `EditOwnership`, `EditSource`, `EditTransaction`, `EnterDirection`, `ExcelExportOptions`, `ExcelSheet`, `ExcelSheetCell`, `ExcelSheetColumn`, `ExcelSheetMerge`, `ExcelSheetRow`, `ExpandedState`, `ExportHeaderCell`, `ExportOptions`, `ExportRowScope`, `ExportTable`, `ExportValue`, `FillDirection`, `FillHandleCell`, `FillKeyEvent`, `FillMove`, `FilterCondition`, `FilterJoin`, `FilterOperand`, `FilterTypeDefinition`, `FilterTypeRegistry`, `FindMatch`, `FindState`, `FocusKeyEvent`, `FocusMove`, `FocusMoveOptions`, `FocusPosition`, `FormatOptions`, `GrandTotalRowPosition`, `GridCell`, `GridCellEditor`, `GridCellEditorProps`, `GridColumn`, `GridHeader`, `GridRow`, `GroupingState`, `GroupLayout`, `InMemoryDataSourceOptions`, `LayoutStateContext`, `LayoutStateEntry`, `LayoutStateProvider`, `MultiSortModifier`, `NavigationMode`, `PaginationState`, `PasteRejection`, `PasteResult`, `PivotResult`, `PivotState`, `RatingCellEditorOptions`, `RememberedScroll`, `Row_DetailRow`, `Row_GridProperties`, `Row_RowDragging`, `Row_RowEditing`, `Row_RowGrouping`, `RowActivateEvent`, `RowPinningPosition`, `RowPinningState`, `RowSelectAllCheckedState`, `RowSelectAllScope`, `RowSelectAllState`, `RowSelectionModel`, `RowSelectionState`, `RowValidationContext`, `RowValidator`, `SetFilterEntry`, `SetFilterModel`, `SetFilterValue`, `SkeletonCellContext`, `SortingState`, `SparklineCellOptions`, `SparklineProps`, `SparklineType`, `SparklineValue`, `Table_AdvancedFilter`, `Table_Aggregation`, `Table_CellEditing`, `Table_CellFormula`, `Table_CellRange`, `Table_ClientPaging`, `Table_Clipboard`, `Table_ColumnReordering`, `Table_ConditionFilter`, `Table_DetailRow`, `Table_EditDraft`, `Table_EditHistory`, `Table_FillHandle`, `Table_FilterRow`, `Table_Find`, `Table_GridLayout`, `Table_GridProperties`, `Table_GroupTree`, `Table_Help`, `Table_KeyboardNavigation`, `Table_PivotMode`, `Table_RememberState`, `Table_RowDragging`, `Table_RowEditing`, `Table_RowGrouping`, `Table_RowSelectAll`, `Table_SavedViews`, `Table_ServerRowModel`, `Table_SetFilter`, `Table_TreeData`, `TableOptions_AdvancedFilter`, `TableOptions_Aggregation`, `TableOptions_CellEditing`, `TableOptions_CellFormula`, `TableOptions_CellMenu`, `TableOptions_CellRange`, `TableOptions_ClientPaging`, `TableOptions_Clipboard`, `TableOptions_ColumnDataType`, `TableOptions_ColumnMenu`, `TableOptions_ColumnReordering`, `TableOptions_ColumnTextWrap`, `TableOptions_ConditionFilter`, `TableOptions_Density`, `TableOptions_DetailRow`, `TableOptions_EditDraft`, `TableOptions_EditHistory`, `TableOptions_FillHandle`, `TableOptions_FilterRow`, `TableOptions_Find`, `TableOptions_GridDirection`, `TableOptions_GridLayout`, `TableOptions_GridProperties`, `TableOptions_GridText`, `TableOptions_GroupTree`, `TableOptions_Help`, `TableOptions_KeyboardNavigation`, `TableOptions_LoadingSkeleton`, `TableOptions_MultiSortModifier`, `TableOptions_PivotMode`, `TableOptions_RememberState`, `TableOptions_RowDragging`, `TableOptions_RowEditing`, `TableOptions_RowNavigation`, `TableOptions_RowSelectAll`, `TableOptions_SavedViews`, `TableOptions_ServerRowModel`, `TableOptions_TreeData`, `TableState_AdvancedFilter`, `TableState_Aggregation`, `TableState_EditDraft`, `TableState_EditHistory`, `TableState_FillHandle`, `TableState_GridProperties`, `TableState_Help`, `TableState_PivotMode`, `TableState_RowEditing`, `TableState_RowSelectAll`, `Updater`

</details>

## @prt-ts/advance-data-grid/excel

### Functions and values

| Name | What it is |
| --- | --- |
| `createExcelWorkbook(grid, options)` | Builds an ExcelJS workbook from the grid; add sheets or styles before writing it. |
| `downloadExcel(grid, options)` |  |
| `downloadWranglerExcel(sheets, options)` | Saves the sheets as an .xlsx file; pass it as the `excel` prop of `<DataWrangler>`. |
| `excelDateFormat(locale, options)` | The Excel date format that shows dates the way `Intl.DateTimeFormat` would. |
| `excelNumberFormat(value, locale, options)` | The Excel number format that shows `value` the way `Intl.NumberFormat` would. |
| `exportToExcel(grid, options)` | The grid as .xlsx file bytes. |
| `parseExcel(file)` | Reads an .xlsx file into `sheets` for `<DataWrangler>`: one for every worksheet that isn't empty. The first filled row holds the column names; empty rows between the others are kept, and formulas give their last result. |
| `wranglerExcel(sheets)` | Writes the sheets as one .xlsx file, with real numbers and dates. |

<details>
<summary>Types (2)</summary>

`ExcelDownloadOptions`, `ExcelExportOptions`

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

`CellRangeChartColumn`, `CellRangeChartData`, `CellRangeChartOptions`, `CellRangeChartPoint`, `CellRangeChartSeries`, `DataGridChartProps`, `DataGridChartType`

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

`CellInput`, `FormulaArgument`, `FormulaEngine`, `FormulaEngineOptions`, `FormulaErrorCode`, `FormulaFunction`, `FormulaRange`, `FormulaValue`, `GridFormulasOptions`

</details>

## @prt-ts/advance-data-grid/wrangler

### Components

| Name | What it is |
| --- | --- |
| `<DataWrangler>` | Explores and cleans tabular data, step by step: a summary of the data, an analysis of each column, operations with a preview of what they change, steps that can be edited, and pandas code that does the same. |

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
| `suggestWranglerSteps(table)` | Likely problems in the whole table: rows first, then column by column. |
| `transposeWranglerTable(table)` | Swaps rows and columns, as `data` and `columns` for a new sheet. The first column gives the new columns their names when its values are all there and all different, as ids are. |
| `useDataWrangler(options)` | The state behind `<DataWrangler>`, for building your own UI. |
| `wranglerAggregations` |  |
| `wranglerCsv(table, options)` | The table as CSV; text that a spreadsheet would run as a formula is prefixed with `'`, as in the grid's export. |
| `WranglerError` | A problem to show the user, such as a column that no longer exists. |
| `wranglerJson(table, options)` | The table as a JSON array of rows, dates written like in the CSV. `limit` keeps the first rows only. |
| `wranglerPandasCode(results)` | A pandas `clean_data` function that does what the steps do. Failed and skipped steps are left out. |
| `wranglerRecords(table)` | The table as plain row objects. |

<details>
<summary>Types (33)</summary>

`DataWranglerInstance`, `DataWranglerOptions`, `DataWranglerProps`, `WranglerAggregation`, `WranglerChange`, `WranglerColumn`, `WranglerColumnInput`, `WranglerColumnProfile`, `WranglerColumnType`, `WranglerDiff`, `WranglerDiffColumn`, `WranglerDiffRow`, `WranglerDraft`, `WranglerHistogramBin`, `WranglerJsonViewProps`, `WranglerLook`, `WranglerOperation`, `WranglerOption`, `WranglerParam`, `WranglerParams`, `WranglerRecord`, `WranglerSheet`, `WranglerSheetInfo`, `WranglerSheetMenuItem`, `WranglerSheetTable`, `WranglerStep`, `WranglerStepResult`, `WranglerSuggestion`, `WranglerSuggestionKind`, `WranglerTable`, `WranglerTableProfile`, `WranglerText`, `WranglerValueCount`

</details>

## @prt-ts/advance-data-grid/monaco

### Components

| Name | What it is |
| --- | --- |
| `<MonacoJsonView>` | Raw JSON in the Monaco editor, with folding and find; the `jsonView` of `<DataWrangler>`. Needs `@monaco-editor/react`. |

<details>
<summary>Types (1)</summary>

`WranglerJsonViewProps`

</details>

## @prt-ts/advance-data-grid/headless

This entry has the hooks, functions and types without any components. Most are also in the main entry. These are only here:


