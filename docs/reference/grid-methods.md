# Grid methods

<!-- Written by scripts/docs.mjs from the source. Run `npm run docs` to update it. -->

What you can call on the Grid that `useDataGrid` returns, on top of the methods of [TanStack Table v9](https://tanstack.com/table/latest/docs/overview). `cell.table`, `row.table` and `column.table` are the same Grid.

See [Call the Grid from code](../guides/custom-layout.md#call-the-grid-from-code) for how to get one.

## Advanced filter

| Method | Type | What it does |
| --- | --- | --- |
| `setAdvancedFilter` | `(updater: Updater<AdvancedFilterModel \| null>) => void` | Sets the `advancedFilter` state. |
| `resetAdvancedFilter` | `(defaultState?: boolean) => void` | Back to `initialState.advancedFilter`, or to none with `true`. |
| `getIsAdvancedFiltered` | `() => boolean` | Whether the Advanced Filter has at least one complete condition. |
| `getActiveAdvancedFilter` | `() => AdvancedFilterModel \| null` | The Advanced Filter without unfinished conditions or empty groups, e.g. to send to a server. |
| `getAdvancedFilterColumns` | `() => Column<TFeatures, TData>[]` | Columns the Advanced Filter can use, in column order. |

## Aggregation

| Method | Type | What it does |
| --- | --- | --- |
| `setColumnAggregation` | `(updater: Updater<ColumnAggregationState>) => void` | Sets the `columnAggregation` state. |
| `getAggregationFn` | `(name: string) => DataGridAggregationFn \| undefined` | The Aggregation registered under a name. |
| `getAggregationLabel` | `(name: string) => string` | An Aggregation's name as shown to users. |
| `getGrandTotalRowPosition` | `() => GrandTotalRowPosition \| null` | Where the grand-total row is, or `null` without one. |

## Cell editing

| Method | Type | What it does |
| --- | --- | --- |
| `setEditingCell` | `(updater: Updater<EditingCellState \| null>) => void` | Sets the `editingCell` state. |
| `getEditingCell` | `() => Cell<TFeatures, TData, unknown> \| undefined` | The cell being edited, if it is still in the rows. |
| `startEditing` | `( rowId: string, columnId: string, options?: { startKey?: string } ) => boolean` | Opens the cell's editor and focuses it; false when the cell can't be edited. |
| `saveCellValue` | `(rowId: string, columnId: string, value: unknown) => boolean` | Saves one cell's value as an Edit Transaction (none when unchanged) without opening its editor; false when it can't be edited. |
| `saveEdit` | `(value: unknown) => void` | Saves `value` into the editing cell as one Edit Transaction (none when unchanged) and closes the editor. |
| `saveEditToCellRange` | `(value: unknown) => void` | Like `saveEdit`, and writes the value to the other editable cells of the Cell Ranges with the same data type, as one undo step. |
| `cancelEdit` | `() => void` | Closes the editor and drops its value. |
| `applyEditTransaction` | `(transaction: EditTransaction) => EditTransaction` | Applies changes as one undo step and returns them as stored; paste and fill go through here too. |

## Cell formula

| Method | Type | What it does |
| --- | --- | --- |
| `getFormulaErrorMessage` | `(code: string) => string` | The text-table message for a formula error code. |

## Cell Ranges

| Method | Type | What it does |
| --- | --- | --- |
| `getIsSelectingCellRange` | `() => boolean` | True while a pointer drag is selecting a Cell Range. |
| `getHasCellRange` | `() => boolean` | True when the Cell Ranges cover more than the Focused Cell. |
| `getCellRangeMoveForKey` | `(event: FocusKeyEvent) => FocusMove \| undefined` | The move Shift+key extends the Cell Range by, or `undefined` when the key doesn't extend it. |
| `extendCellRange` | `( move: FocusMove, options?: FocusMoveOptions ) => FocusPosition<TFeatures, TData> \| undefined` | Moves the free corner of the last Cell Range; the Focused Cell stays. Returns the corner's new position. |
| `toggleCellRangeColumns` | `() => boolean` | Makes the last Cell Range cover its columns' full height, or shrinks it to the Focused Cell when it does already; false when they can't be selected. |
| `expandCellRangeToRows` | `() => boolean` | Stretches the last Cell Range over every column; false when no column can be selected. |
| `expandCellRangeToAll` | `() => boolean` | Selects every cell, as whole columns; false when no column can be selected. |
| `getCellRangeSummary` | `() => CellRangeSummary \| undefined` | Figures over the selected cells; undefined while no Cell Range is selected. |

## Client paging

| Method | Type | What it does |
| --- | --- | --- |
| `getIsClientPaging` | `() => boolean` | True when `enablePagination` pages a Client Row Model. |
| `getClientPageIndex` | `() => number` | Page shown: `pagination.pageIndex`, or the last page when there are fewer. |
| `showRowPage` | `(rowId: string) => void` | Goes to the page the row is on, if it is on another one. |

## Clipboard

| Method | Type | What it does |
| --- | --- | --- |
| `copyCellRange` | `(options?: CopyOptions) => ClipboardData \| undefined` | Copies the Cell Range (or the Focused Cell). |
| `cutCellRange` | `(options?: CopyOptions) => ClipboardData \| undefined` | Copies like `copyCellRange`; the source cells are cleared when this text is pasted in the Grid. |
| `clearCellRangeValues` | `() => EditTransaction \| undefined` | Empties the editable cells of the Cell Ranges as one Edit Transaction (source `clear`). |
| `cancelCut` | `() => void` | Forgets a pending cut, so pasting it no longer clears the source. |
| `getHasPendingCut` | `() => boolean` | Whether cut cells are waiting to be pasted. |
| `pasteText` | `(text: string) => PasteResult` | Pastes tab-separated text at the Cell Range as one Edit Transaction (source `paste`, or `cut`). |

## Column fill

| Method | Type | What it does |
| --- | --- | --- |
| `setAvailableWidth` | `(width: number) => void` | Tells the Grid how wide its visible area is; the virtualizer calls it. |
| `getAvailableWidth` | `() => number` | Width in pixels the columns can fill. |
| `subscribeAvailableWidth` | `(listener: () => void) => () => void` | Calls `listener` when the available width changes; returns a function that stops it. |
| `holdColumnsBefore` | `(columnId: string) => void` | Keeps the current widths of the columns before this one while it is resized, so its edge stays under the pointer. |

## Column reordering

| Method | Type | What it does |
| --- | --- | --- |
| `moveColumn` | `(columnId: string, toIndex: number) => void` | Moves a column or Column Group to `toIndex` in `getAllLeafColumns()` order; locked columns keep their positions and groups stay together. |

## Condition filter

| Method | Type | What it does |
| --- | --- | --- |
| `getFilterTypeDefinition` | `(name: string) => FilterTypeDefinition` | A filter type's conditions and how they compare. |

## Data types and locale

| Method | Type | What it does |
| --- | --- | --- |
| `getLocale` | `() => string \| undefined` | The `locale` option. |
| `getDataTypeDefinition` | `(name: DataGridDataType) => DataTypeDefinition` | A data type's formatting, filter and editor. |

## Density

| Method | Type | What it does |
| --- | --- | --- |
| `getDensity` | `() => DataGridDensity` | The `density` in use. |
| `getDensityMetrics` | `() => DensityMetrics` | Row height, header height and cell padding of the density. |

## Detail row

| Method | Type | What it does |
| --- | --- | --- |
| `getHasDetailRows` | `() => boolean` | True when `renderDetailRow` is set. |

## Direction

| Method | Type | What it does |
| --- | --- | --- |
| `getDirection` | `() => DataGridDirection` | The `direction` in use. |

## Draft, validation and saving

| Method | Type | What it does |
| --- | --- | --- |
| `setEditDraft` | `(updater: Updater<EditDraftState>) => void` | Sets the `editDraft` state. |
| `getDraftChanges` | `() => CellChange[]` | The Draft's changes: each Dirty Cell with its saved and its Draft value. |
| `saveDraft` | `() => CellValidationIssue[]` | Saves the Draft (`onEditTransaction`, `onSaveDraft`); returns the invalid and pending cells, which stay. |
| `discardDraft` | `() => void` | Drops every unsaved change. |
| `getValidationIssues` | `() => CellValidationIssue[]` | Draft cells that are invalid or still being checked. |

## Fill handle

| Method | Type | What it does |
| --- | --- | --- |
| `setFillPreview` | `(updater: Updater<CellSelectionBounds \| null>) => void` | Sets the `fillPreview` state. |
| `getFillHandleCell` | `() => FillHandleCell \| undefined` | The cell that carries the Fill Handle: the end corner of the last Cell Range. |
| `getFillBounds` | `( rowId: string, columnId: string ) => CellSelectionBounds \| undefined` | The source plus the cells a fill to this cell covers; undefined when the cell is inside the source. |
| `fillToCell` | `(rowId: string, columnId: string) => EditTransaction \| undefined` | Fills from the last Cell Range up to this cell as one Edit Transaction (source `fill`) and selects the result. |
| `fillCellRange` | `(direction: FillDirection) => EditTransaction \| undefined` | Like Excel's Ctrl+D and Ctrl+R: copies the last Cell Range's first row down it, or its first column across it. A range one cell deep takes the cells above it, or before it. |
| `moveFillPreview` | `(move: FillMove) => FillHandleCell \| undefined` | Grows or shrinks `fillPreview` by one row or column, from the last Cell Range; returns the cell it now reaches. |
| `commitFillPreview` | `() => EditTransaction \| undefined` | Fills the cells `fillPreview` covers, like the end of a Fill Handle drag, and closes it. |
| `getFillMoveForKey` | `(event: FillKeyEvent) => FillMove \| undefined` | The move Alt+Shift+arrow makes, while the Fill Handle is on and a Cell Range is selected. |
| `getFillDirectionForKey` | `(event: FillKeyEvent) => FillDirection \| undefined` | Ctrl/Cmd+D gives `"down"`, Ctrl/Cmd+R `"right"`, while the Fill Handle is on and a Cell Range is selected. |

## Filter row

| Method | Type | What it does |
| --- | --- | --- |
| `getHasFilterRow` | `() => boolean` | Whether the Filter Row shows. |

## Find

| Method | Type | What it does |
| --- | --- | --- |
| `setFind` | `(updater: Updater<FindState>) => void` | Sets the `find` state. |
| `getCanFind` | `() => boolean` | Whether find can open. |
| `getIsFindOpen` | `() => boolean` | Whether the find bar is open. |
| `openFind` | `() => void` | Opens the find bar. |
| `closeFind` | `() => void` | Closes find; its query is kept for the next time it opens. |
| `setFindQuery` | `(query: string) => void` | Sets the text to find. |
| `getFindMatches` | `() => FindMatch<TFeatures, TData>[]` | Cells showing the query while find is open, in display order (row by row). |
| `getFindMatchIndex` | `() => number` | Index of the Focused Cell in `getFindMatches()`, or -1. |
| `findNext` | `() => FindMatch<TFeatures, TData> \| undefined` | Makes the next match after the Focused Cell the Focused Cell, wrapping at the end. |
| `findPrevious` | `() => FindMatch<TFeatures, TData> \| undefined` | Makes the match before the Focused Cell the Focused Cell, wrapping at the start. |

## Grid properties

| Method | Type | What it does |
| --- | --- | --- |
| `getProperties` | `() => DataGridProperties` | What the user changed in the Properties panel. |
| `setProperties` | `(updater: Updater<DataGridProperties>) => void` | Sets the `properties` state: values that replace the props of the same names. |
| `resetProperties` | `(defaultState?: boolean) => void` | Back to `initialState.properties`, or to the props alone with `true`. |

## Group tree

| Method | Type | What it does |
| --- | --- | --- |
| `getGroupTreeColumnId` | `() => string \| undefined` | The column that shows the groups as a tree; `undefined` when they aren't. |

## Help

| Method | Type | What it does |
| --- | --- | --- |
| `setHelpOpen` | `(updater: Updater<boolean>) => void` | Sets the `helpOpen` state. |
| `getCanOpenHelp` | `() => boolean` | Whether Help is offered. |
| `getIsHelpOpen` | `() => boolean` | Whether Help is open, in its popup or in the side panel. |
| `openHelp` | `() => void` |  |
| `closeHelp` | `() => void` |  |

## Keyboard navigation

| Method | Type | What it does |
| --- | --- | --- |
| `getFocusPosition` | `() => FocusPosition<TFeatures, TData> \| undefined` | The Focused Cell, or the first cell when none is focused or it is no longer shown. |
| `moveFocus` | `( move: FocusMove, options?: FocusMoveOptions ) => FocusPosition<TFeatures, TData> \| undefined` | Moves the Focused Cell; `undefined` when the move would leave the row (Tab at its end). |
| `getFocusMoveForKey` | `(event: FocusKeyEvent) => FocusMove \| undefined` | The move a key press stands for, or `undefined` when the Grid ignores the key. ArrowLeft/ArrowRight swap in RTL. |
| `getEnterMove` | `(back?: boolean) => FocusMove` | The move Enter makes, or Shift+Enter with `back`; follows `enterDirection`. |

## Loading skeleton

| Method | Type | What it does |
| --- | --- | --- |
| `getIsLoading` | `() => boolean` | Whether the first rows are loading. |
| `getSkeletonRowCount` | `() => number` | How many Loading Skeleton rows show. |
| `getEmptyReason` | `() => DataGridEmptyReason \| null` | Why the grid shows no rows, or null when it shows rows or is loading. |
| `clearAllFilters` | `() => void` | Clears column filters, the global filter and the Advanced Filter, whichever are registered. |

## Pivot mode

| Method | Type | What it does |
| --- | --- | --- |
| `setPivot` | `(updater: Updater<PivotState>) => void` | Sets the `pivot` state. |
| `resetPivot` | `(defaultState?: boolean) => void` | Back to `initialState.pivot`, or to no pivot with `true`. |
| `getIsPivotMode` | `() => boolean` | True when Pivot Mode is on. |
| `togglePivotMode` | `(value?: boolean) => void` | Turns Pivot Mode on or off. |

## Remember state

| Method | Type | What it does |
| --- | --- | --- |
| `markReturn` | `() => void` | With `rememberState`'s `when: "marked"`: call it just before you navigate to an edit or view page, so the Grid is restored when the user comes back. |
| `getIsWaitingForState` | `() => boolean` | Whether the Grid still looks for a remembered state and shows its skeleton. |
| `getIsRestoringState` | `() => boolean` | Whether a remembered state is in use but its rows and scroll position aren't on screen yet. |
| `getScrollToRestore` | `() => RememberedScroll \| undefined` | The scroll position to go back to once there are rows. |
| `finishRestoringState` | `() => void` | Ends the restore: the scroll position is reached, or the user moved on. |
| `setScrollReader` | `(read: () => RememberedScroll) => void` | Sets how the scroll position is read when the state is stored. |
| `rememberStateSoon` | `() => void` | Stores the state soon, after a change the Grid's own state doesn't show. |
| `openRememberedState` | `() => () => void` | Restores a remembered state and starts remembering; `useDataGrid` calls it. Returns a function that stores the state on leaving. |
| `subscribeRememberedState` | `(listener: () => void) => () => void` | For `useSyncExternalStore`: called when the search for a state or the restore ends. |
| `getRememberedStateVersion` | `() => number` |  |

## Row dragging

| Method | Type | What it does |
| --- | --- | --- |
| `getCanDragRows` | `() => boolean` | Whether rows can be dragged now. |
| `moveRow` | `(rowId: string, targetRowId: string) => void` | Moves a row into `targetRowId`'s place and reports it through `onRowMove`. |

## Row editing

| Method | Type | What it does |
| --- | --- | --- |
| `setEditingRow` | `(updater: Updater<EditingRowState \| null>) => void` | Sets the `editingRow` state. |
| `startRowEditing` | `(rowId: string, columnId?: string) => boolean` | Opens editors for every editable cell of the row; saves the row being edited first. |
| `saveRowEdit` | `() => boolean` | Saves the editing row as one Edit Transaction; false while a cell or the row rule blocks it. |
| `editNextRow` | `() => boolean` | Saves the editing row, then opens the next row that can be edited, at its first editable cell; false while something blocks the save. |
| `cancelRowEdit` | `() => void` | Closes the row's editors and restores the row. |
| `getEditingRowId` | `() => string \| undefined` | Id of the row being edited in row edit mode. |
| `getRowEditError` | `() => string \| undefined` | The row validator's error for the editing row. |

## Row grouping

| Method | Type | What it does |
| --- | --- | --- |
| `groupByColumn` | `(columnId: string, index?: number) => void` | Groups rows by a column at `index` in the grouping order (default last); moves it if already grouped. |
| `getIsRowGrouping` | `() => boolean` | True when Row Grouping is active (grouping holds at least one column). |

## Row selection

| Method | Type | What it does |
| --- | --- | --- |
| `setRowSelectAll` | `(updater: Updater<RowSelectAllState>) => void` | Sets the `rowSelectAll` state. |
| `getRowSelectAllScope` | `() => RowSelectAllScope` | The `rowSelectAllScope` in use. |
| `selectAllRows` | `(scope?: RowSelectAllScope) => void` | Selects exactly the selectable rows in the scope; with a Server Row Model, every row matching the filter, loaded or not. |
| `selectLoadedRows` | `() => void` | Selects the rows the grid has loaded (all filtered rows without a Server Row Model). |
| `clearRowSelection` | `() => void` | Unselects every row. |
| `toggleRowSelectAll` | `(scope?: RowSelectAllScope) => void` | Clears when every row in the scope is selected, otherwise selects them all. |
| `getRowSelectAllCheckedState` | `( scope?: RowSelectAllScope ) => RowSelectAllCheckedState` | Whether all, some or none of the rows are selected. |
| `getRowSelectionModel` | `() => RowSelectionModel` | The selection as row ids, or as "all rows except"; use it with a Data Source. |

## Saved layout

| Method | Type | What it does |
| --- | --- | --- |
| `getLayout` | `() => DataGridLayout` | The current layout as JSON-safe data, for `setLayout` or `initialLayout`. |
| `setLayout` | `(layout: DataGridLayout) => void` | Applies a saved layout through each slice's `on*Change`; unknown columns are ignored. |

## Saved views

| Method | Type | What it does |
| --- | --- | --- |
| `getSavedViews` | `() => DataGridView[]` | The saved views, in the order the panel lists them. |
| `getActiveView` | `() => DataGridView \| null` | The view in use, or `null` for the original layout. |
| `getDefaultView` | `() => DataGridView \| null` | The view the Grid opens with, or `null` for the original layout. |
| `getIsViewChanged` | `() => boolean` | Whether the layout differs from the active view, or from the original layout without one. |
| `getViewsState` | `() => DataGridViewsState` | Where the views are: on their way, ready, or failed to load. |
| `getViewsSaveState` | `() => DataGridViewsSaveState` | Whether the last `setViews` is done, still running, or failed. |
| `getIsWaitingForViews` | `() => boolean` | Whether the Grid still waits for its first view and shows its skeleton. |
| `getCanSaveViews` | `() => boolean` | Whether views can be saved: `setViews` is set, and loading them didn't fail. |
| `resumeView` | `(viewId: string \| null) => void` | Marks a view as the active one without applying its layout, for a Grid that goes back to where the user was. |
| `applyView` | `(viewId: string \| null) => void` | Shows a view, or the original layout for `null`. |
| `saveView` | `(name: string) => void` | Saves the current layout as a new view and makes it the active one. |
| `updateView` | `(viewId?: string) => void` | Saves the current layout into a view: the active one when no id is given. |
| `renameView` | `(viewId: string, name: string) => void` |  |
| `moveView` | `(viewId: string, index: number) => void` | Moves a view to another place in the list, counted from 0. |
| `setDefaultView` | `(viewId: string \| null) => void` | Makes the Grid open with a view, or with its original layout for `null`. |
| `deleteView` | `(viewId: string) => void` | Removes a view; the layout stays as it is. |
| `retryLoadingViews` | `() => void` | Calls `getViews` again after it failed; the layout stays as it is. |
| `retrySavingViews` | `() => void` | Calls `setViews` again after it failed. |
| `openViews` | `() => () => void` | Starts the first load; `useDataGrid` calls it. Returns a function that ignores the result. |
| `subscribeViews` | `(listener: () => void) => () => void` | For `useSyncExternalStore`: called when the views or their states change. |
| `getViewsVersion` | `() => number` | Goes up each time the views or their states change. |

## Server Row Model

| Method | Type | What it does |
| --- | --- | --- |
| `getIsServerRowModel` | `() => boolean` | Whether rows come from a Data Source. |
| `getServerBlockSize` | `() => number` | The `serverBlockSize` in use. |
| `getIsServerPaging` | `() => boolean` | Whether the Data Source loads one page at a time. |
| `getServerPageIndex` | `() => number` | Page shown in page-number mode: `pagination.pageIndex`, or 0 once the sort or filters changed. |
| `getServerRowOffset` | `() => number` | Server index of the first top-level row laid out: the page's first row when paging, else 0. |
| `getServerRowCount` | `() => number` | Rows to lay out: the total (or the page's rows) when known, else the loaded rows plus one block. |
| `getServerPageRowCount` | `() => number` | Page-number mode: top-level rows on the page shown (a page counts top-level Group Rows, not their children). |
| `getServerTotalRowCount` | `() => number \| undefined` | Total rows when the Data Source has said (top-level rows when paging), else undefined. |
| `getServerRows` | `() => Row<TFeatures, TData>[]` | Rows in display order (open Group Rows followed by their children); rows not loaded are holes. |
| `getServerRowState` | `(index: number) => DataGridServerRowState` | Whether the row at an index is loaded, loading or failed. |
| `getServerBlockRange` | `(index: number) => [number, number]` | The rows `[start, end)` of the block holding the row at `index`, in display order. |
| `loadServerRows` | `(startRow: number, endRow: number) => void` | Requests the blocks covering rows `startRow` to `endRow` (exclusive) that aren't cached. |
| `retryServerRows` | `() => void` | Requests the failed blocks again. |
| `refreshServerRows` | `() => void` | Clears the cache; the rows on screen load again. |
| `getServerEmptyReason` | `() => DataGridEmptyReason \| null` | Why the Data Source shows no rows, or `null` when it has rows. |
| `subscribeServerRows` | `(listener: () => void) => () => void` | For `useSyncExternalStore`: called when a block arrives or fails. |
| `getServerRowsVersion` | `() => number` | Goes up each time server rows change. |
| `getServerPivotResultColumns` | `() => DataGridPivotResultColumn[] \| undefined` | In Pivot Mode: the result columns the Data Source last returned for the current pivot settings. |

## Set Filter

| Method | Type | What it does |
| --- | --- | --- |
| `subscribeSetFilterValues` | `(listener: () => void) => () => void` | For `useSyncExternalStore`: called when Data Source values arrive or fail. |
| `getSetFilterValuesVersion` | `() => number` | Goes up each time Set Filter values change. |
| `refreshSetFilterValues` | `() => void` | Drops the Data Source values; they load again when a Set Filter needs them. |

## Text

| Method | Type | What it does |
| --- | --- | --- |
| `getText` | `() => DataGridText` | The Grid's words, with the `text` option applied. |

## Tree data

| Method | Type | What it does |
| --- | --- | --- |
| `getIsTreeData` | `() => boolean` | True when rows come from `getSubRows` or `getDataPath`. |

## Undo and redo

| Method | Type | What it does |
| --- | --- | --- |
| `setEditHistory` | `(updater: Updater<EditHistoryState>) => void` | Sets the `editHistory` state. |
| `getCanUndo` | `() => boolean` | Whether there is an edit to undo. |
| `getCanRedo` | `() => boolean` | Whether there is an edit to redo. |
| `undo` | `() => EditTransaction \| undefined` | Reverts the last Edit Transaction with a new one of source `undo`; returns it. |
| `redo` | `() => EditTransaction \| undefined` | Re-applies the last undone Edit Transaction with a new one of source `redo`; returns it. |
| `clearEditHistory` | `() => void` | Forgets every undo and redo step. |
| `getEditHistoryActionForKey` | `( event: EditHistoryKeyEvent ) => EditHistoryAction \| undefined` | Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y redo. |
