# @prt-ts/advance-data-grid

## 1.11.0

### Minor Changes

- 064b07d: Help can be read beside the Grid. In a Grid with a side panel, the Help popup has an **Open in side panel** button that moves it there, on the same topic, so people can follow the tips while they use the Grid. **Open in popup** moves it back. Help still opens as a popup.

### Patch Changes

- ddc2cee: The Focused Cell has a thinner, lighter outline while it is part of a Cell Range, so selecting a column no longer looks like two selections.

## 1.10.0

### Minor Changes

- 996b918: Data Wrangler: open objects and lists inside the same workspace. They are no longer turned into JSON text: they come back as they were loaded, and a click or Enter on a cell opens one with its own search, filters, analysis and Raw JSON. A breadcrumb or Escape goes back, Previous and Next open the same column of other rows, and Open as new sheet makes it a Sheet to clean. New Operations expand an object into columns and turn a list into rows. Operations read objects and lists as their JSON text.
- ee9b1d1: Grids whose rows open something can now work by row instead of by cell. Set `navigationMode="row"`, and handle `onRowActivate` to open the item:
  
  ```tsx
  <DataGrid
    navigationMode="row"
    onRowActivate={(row) => router.push(`/orders/${row.original.id}`)}
  />
  ```
  
  - A click anywhere on the row, or Enter, calls `onRowActivate`. It gets the event too, so you can open a new tab on Ctrl or Cmd.
  - The arrow keys move between rows, and the outline is around the row. Space ticks it when `enableRowSelection` is on.
  - Right goes into the row: the arrow keys then move between its cells, and Enter presses a cell's button or link. Escape comes back to the whole row.
  - Buttons, links, checkboxes and drag handles in a row keep their own clicks. Selecting text doesn't open the row. Group Rows open and close.
  - Cell Ranges, the Fill Handle and editing are off, and copy takes the whole row.
  
  Users can switch between cells and rows with **Navigate by** in the Properties panel. It is saved with the layout. To leave it out, remove the `navigationMode` item with `propertyItems`.
  
  Grids that don't set `navigationMode` go by cell, as before.
- 996b918: The Data Wrangler can remove original Sheets: set `removableSheets` to let users do it, or call `removeSheet` from your code. The last Sheet can't be removed.
- 996b918: The Data Wrangler can use a row as the column names, for files with title rows above their header. Blank cells keep the old name and repeated names get a number.
- 996b918: Data Wrangler: the new `defaultSheet` prop names the Sheet to start on.
- 996b918: Users can edit, paste and fill cells in the Data Wrangler. Each change is a Cleaning Step. Turn it off with `enableCellEditing={false}`.
- 1cb189b: Data Wrangler: a right-click menu on cells, a compact bar for the selection, Delete removes selected columns and checked rows, Remove all clears every Cleaning Step, and a new Operation combines columns into one.
- 1cb189b: Data Wrangler: show Raw JSON in the Monaco editor. Install the optional `@monaco-editor/react` package and pass `MonacoJsonView` from the new `/monaco` entry as `jsonView`.
- 1cb189b: Data Wrangler: tabs show each Sheet's row count and a dot for unsaved steps, `markSaved` clears the dot, `failed` says when a step can't run, and `sheetMenuItems` adds your own actions to a Sheet. An item of a Grid's cell menu can now remove the row it was opened on.
- b38cc5c: Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y undo and redo Cleaning Steps in the Data Wrangler. The pandas code for dropping duplicates, grouping, filling with the most frequent value and using a row as headers now gives the same result as the grid for columns that mix types or hold objects and lists.
- 1cb189b: Data Wrangler: `readOnly` for looking without changing, `loading` and `emptyState`, `frozenColumns`, `cellStyle` for colors by value, and `groupBy` for group rows.

### Patch Changes

- 996b918: Data Wrangler: values keep their own type. A column that mixes numbers and text no longer turns `1` into `"1"`, a `text` column type converts nothing, and Operations, statistics, pandas code and CSV, JSON and Excel exports handle mixed columns. **Change type** can turn a mixed column into text.

## 1.9.0

### Minor Changes

- ded9dfe: Opening a side panel from the keyboard goes into it, and Tab stays inside until Escape closes it and comes back to its button.

## 1.8.0

### Minor Changes

- 8b07cda: A header's filter button now shows only when you point at the header or focus it, like its sort and menu buttons. It stays in view while the column is filtered or its filter is open, and always shows on touch screens.
- 3a091d5: Tab now goes into the Grid and out of it again in one step, and the arrow keys do the moving inside.
  
  **These keys change when you upgrade:**
  
  - **Tab into the Grid** goes to the cell you were on last, or to the first column's header. It used to go to the first cell.
  - **Tab and Shift+Tab on a cell** leave the Grid. They used to move along the row. While you edit a cell, Tab still saves and moves on.
  - **The side panel's buttons** are one stop for Tab. The arrow keys, Home and End move between them.
  - Cells no longer have `tabindex="0"`. If your tests look for it, use the focused cell instead.
- 8b07cda: Help has an **Accessibility** topic: using the Grid without a mouse and with a screen reader, and what it does for reduced motion and touch screens. Its id for `helpTopics` is `accessibility`.
- 07caf43: Detail Rows can be used from the keyboard. Opening a row with Right or Space goes into its Detail Row, Tab stays inside, and Escape comes back to the row. Right on a row that is already open goes in too; it used to move to the next cell, which Alt+Right now does.
- 3a091d5: Alt+Right and Alt+Left (Option on a Mac) move past an expandable cell without opening or closing its row.

### Patch Changes

- 8b07cda: Delete, cut, paste and fill now suit every kind of cell. Delete no longer breaks the page on multi-select and tags cells.
  
  - Delete and cut empty multi-select and tags cells to `[]`, as **Clear selection** does, and untick checkboxes and switches to `false`. Other cells still get `null`.
  - Delete and cut leave columns with `editorClearable: false` alone, since those must always have a value.
  - Text pasted into multi-select and tags cells is read as a list ("Online, Retail"). Text naming an option the column doesn't have is rejected.
  - Fill turns a value into the other column's type, such as the text "42" into the number 42, and skips cells it doesn't fit. It used to write the value as it was.
  - Copying between number, currency and percent columns keeps every decimal.
  - A Cell Editor of your own whose value is a list can say so with `multiple: true`.
- 8b07cda: Clicking a selected column's header again now leaves nothing selected. It used to leave one cell selected, somewhere down the column. Focus stays on the header.

## 1.7.0

### Minor Changes

- 50c99ea: More keyboard shortcuts, and Help for the people who use the Grid.
  
  **These keys change when you upgrade:**
  
  - **Enter on a column header** still sorts at once, and now also goes into the header: Tab moves between its sort, filter and menu buttons, and Escape comes back out. Shift+Enter and Ctrl/Cmd+Enter add to the sort and stay on the header.
  - **Delete or Backspace** empties the selected editable cells, as one undo step. `onEditTransaction` gets it with the new source `clear`.
  - **Space on a header** only picks the column up. It no longer sorts a column that can't be moved.
  - **Shift+Space** selects whole rows, also on a cell that opens its row.
  - **A ? button** shows at the bottom of the side panel, and Ctrl/Cmd+/ opens the same Help. `disableHelp` removes both, and `helpTopics` changes what it says.
  
  **New keys:**
  
  - With `enableFillHandle`, Alt+Shift+arrows fill any number of cells in any direction.
  - Ctrl/Cmd+D and Ctrl/Cmd+R on one cell copy the cell above it, or to its left.
  - Ctrl/Cmd+A selects all cells, and Ctrl/Cmd+Enter saves an edit to all the selected cells.
  - Alt+Arrow Down opens the cell menu, for keyboards without a Menu key.

## 1.6.0

### Minor Changes

- fbb6211: The actions of the Properties panel are a list with an icon for each, like the column menu. Your own `action` items take an `icon`.
- ab24dbb: **Make tree by this column** in the column menu groups the rows as a tree inside the first column, instead of giving each grouped column its own space at the start. Start that way with `groupLayout="tree"`, and choose the column with `treeColumnId`. It works with sorting, Pivot Mode, exports, Find, saved layouts and Saved Views.
- 36d32d2: The row of an open group, and of a parent in Tree Data, now stays at the top of the Grid while the rows under it scroll. Turn it off with `stickyGroups={false}`, or with the switch in the Properties panel.

## 1.5.0

### Minor Changes

- 9dd00d9: `getExcelSheet(grid, options)` returns the Grid as plain worksheet data: values, number formats, column widths, merged headers, frozen panes and outline levels. Pass it to any library that writes .xlsx files, so `exceljs` is no longer needed for the Excel export. `downloadExcel` still works as before, with `exceljs`.

## 1.4.0

### Minor Changes

- da36c72: `editorPlaceholder` on a column shows a hint in the empty input of its Cell Editor: text, long text, numbers, dates, times, tags and async pickers. It takes text, or a function that gets the cell. "Clear selection" now has an × in front.
- bbdd8b7: New **Properties** panel: add `"properties"` to the side panel's `panels` and users can change the Grid themselves. It has density, text size, stripes, borders, text wrapping, filter row, status bar, totals, pages, frozen columns, edit mode and more, plus buttons to expand or collapse all, fit the columns and reset the Grid. Settings are saved in the layout and in Saved Views (not rows per page or open levels), and Grids in Detail Rows follow what the user changes in the look. `propertyItems` removes, reorders or adds settings.
  
  New props that go with it: `rowNumbers`, `highlightRow`, `fontSize`, and `wrapText` for every column.

### Patch Changes

- bbdd8b7: Rows with automatic heights no longer overlap after a pinned total row or the filter row is shown or hidden.
- da36c72: Select and multi-select editors no longer draw a focus ring around the whole list, where "Clear selection" cut through it. The highlighted option shows where you are.

## 1.3.0

### Minor Changes

- 78fc75d: `bordered` puts a border around every cell, in the shadcn and Fluent Grids. It can be used together with `striped`.
- d2e47e2: In select, multi-select and async picker editors, the up and down arrows now wrap around: down on the last option goes to the first, and up on the first goes to the last.

### Patch Changes

- a0b5308: Opening the filter of a Yes/No column no longer crashes the page. It starts at "Any".
- fd34608: A date stored as text, such as `"2026-03-04"`, is now that day in every time zone. In time zones behind UTC, cells, the date editor and the Excel export showed the day before. Text that isn't a real day, such as `"2026-02-31"`, is shown as it is.
- 6fd146b: The long-text, tags and date editors fill their popup when the column is wide.

## 1.2.0

### Minor Changes

- 0157c82: The bar above the Grid, in the shadcn and Fluent Grids:
  
  - `title` and `description` show at its start. Each takes text, elements, or a function that gets the Grid and its row counts. The title names the Grid when there is no `aria-label`.
  - With a title, the Group Panel gets its own line below.
  - `toolbar` draws the whole bar from the built-in pieces in `parts` and your own.
  - `DataGridTitle` is there for layouts you build with `useDataGrid`.

## 1.1.0

### Minor Changes

- 0ae2e7b: Editing from the keyboard, in the shadcn and Fluent Grids.
  
  **Changed defaults**
  
  - Enter now goes to the next cell of the row, and on to the next row at its end. Set `enterDirection="column"` to go down as before.
  - A popup Cell Editor keeps the keyboard until it closes: Tab stays inside, and Enter or Escape goes back to the cell. The next Enter moves on.
  - With `editMode="row"`, Enter goes through the row's cells instead of saving. On the last cell it saves and edits the next row. Ctrl+Enter saves from any cell, and a click outside the row saves it. Put `data-keep-row-editing` on elements of your own that must not.
  - While a popup editor is open, its cell shows the value on one line, and a row with `rowHeight="auto"` keeps its height instead of growing.
  - Select, multi-select and async picker editors end with "Clear selection". Set `editorClearable: false` on a column to leave it out.
  
  - While a row is edited, only the cell you are in has the strong border. The row's other editors have a thin gray one.
  
  **Fixed**
  
  - In a row being edited, the editor no longer takes focus back when you move to a control outside the Grid.
  
  **Added**
  
  - `editorIcon` on a column, `icon` on a Cell Editor and `editorIcons="always"` on the Grid set the icons of dropdowns, calendars and other popup editors.
  - `editActions={false}` hides the Grid's Save, Cancel and Discard buttons, and `gridRef` gives your own buttons `saveRowEdit()`, `cancelRowEdit()`, `saveDraft()` and `discardDraft()`.
  - `editNextRow()` on the Grid.

## 1.0.0

### Major Changes

- ab6becf: The first stable release. From here on, a change that breaks your code only comes with a new major version.

### Minor Changes

- 346f34c: The Data Wrangler has a new layout, in both the shadcn and the Fluent UI version:
  
  - A summary panel with the data's shape, quality and column types, and suggestions for problems it finds.
  - An analysis of the clicked column: counts, statistics, distribution and most common values.
  - Compact column headers. The charts in them are now off until switched on, and the View menu shows and hides each part.
  - Search, filters, row numbers and row checkboxes. Selected rows and columns can be removed, or extracted or transposed to a new sheet.
  - Several sheets through `sheets`, each with its own steps, and `parseExcel`, `wranglerExcel` and `downloadWranglerExcel` in the `/excel` entry.
  - A Raw JSON tab, and JSON and Excel exports.
  
  `onStepsChange` also receives the sheet's id. The texts `summaryOf`, `allData`, `showCode`, `hideCode` and `distinct` are gone.
- ed89cde: Set `fixed: "start"` or `fixed: "end"` on a column to keep it at that edge: users can't move or unpin it, and the columns they pin go inside it. Tick boxes and drag handles now stay outside the columns pinned to the start.
- 60a4ce3: A Fluent UI version of the Grid, at `@prt-ts/advance-data-grid/fluent`. It follows your `FluentProvider` theme and needs no Tailwind. It has the same features, props and building blocks as the shadcn Grid, except charts. The Data Wrangler is at `@prt-ts/advance-data-grid/fluent/wrangler`. Fluent UI is an optional peer dependency.
- d5fe9ab: Draw the Grid's footer yourself: `statusBar` also takes a function, and the new `pagination` prop does the same for the page controls. Both get the numbers and the built-in pieces, so you can reorder, leave out or replace any of them. `<DataGridStatusBar>` and `<DataGridPagination>` take the same function as `children`.
- 608327f: A Set Filter on a column whose cells hold lists now has one entry per item, instead of one per combination. A row shows when any of its items is ticked. Saved Set Filters on such a column that hold a joined combination no longer match and need setting again.
- 36e65b1: The shadcn Grid's popups, menus, inputs and buttons have smaller corners. They still scale with your theme's `--radius`.
- a144a29: React 18 is now supported, as well as React 19. The `react` and `react-dom` peer ranges are `>=18`.
- c6ff4d9: Bring users back to where they were: set `rememberState="orders"`, and when they leave the page and return in the same browser tab, their filters, search, sort, layout, page, open groups, scroll position and focused cell come back. The state is kept in the browser's IndexedDB, used once, within 30 minutes. With `when: "marked"`, only visits you mark with `grid.markReturn()` are restored, such as after an Edit button. `clearRememberedState()` forgets it, for example at sign-out.
- 278b062: Saved Views: give the Grid `getViews` and `setViews`, and users can save the layout under a name, switch between views, reorder, rename and delete them, and choose the one to open with, in a new Views panel. Views load at the same time as the rows, and the Grid shows its original layout as a skeleton meanwhile. If they fail, or take longer than `viewsTimeout` (5 seconds unless you set it), the Grid opens with its original layout.
- b107bb7: Scrolling very fast shows skeleton rows instead of a blank area until the rows catch up.

### Patch Changes

- f92169a: A `ref` on a building block no longer replaces the Grid's own. Before, a `ref` on `DataGridHeaderCell`, `DataGridRowDragHandle` or `DataGridGroupPanel` stopped drag and drop, and one on `DataGridRoot`, `DataGridEmptyState`, `DataGridSelectAllCheckbox` or `DataGridAdvancedFilter` broke scrolling, sizing, menus or focus.
- c5181b9: Types for `/headless`, `/excel`, `/charts`, `/formulas` and `/wrangler` now resolve in projects that use `moduleResolution: "node"`, such as SharePoint Framework.
- e40e0bb: You can click and type in a header's filter again when `enableColumnSelection` is on. Before, a press in the popup selected the column and moved focus to a cell.
- 958aae4: A page rendered on a server shows the Grid's headers and a Loading Skeleton until React starts, instead of an empty frame. Escape now cancels a drag in the Columns panel; before, the column stayed picked up.

## 0.1.2

### Patch Changes

- 87155db: The package now includes its MIT license file.

## 0.1.1

### Patch Changes

- 395c7ed: First version published to npm. It has the same features as 0.1.0, which was tagged but never published.

## 0.1.0

### Minor Changes

- ce1ff9f: Add the Advanced Filter: one filter that combines conditions across many columns with nested AND and OR groups. `advancedFilter` on `DataGrid` shows an "Advanced filter" button that opens the builder (`DataGridAdvancedFilterButton`, or the `DataGridAdvancedFilter` builder on its own); add conditions and groups, pick a column, condition and value, and remove them again, all from the keyboard. The state is a plain JSON `AdvancedFilterModel` in `state.advancedFilter` / `onAdvancedFilterChange`, so it can be controlled, saved and restored. How it combines with other filters: a row shows only when it passes every column filter, Quick Search and the Advanced Filter; unfinished conditions and empty groups are ignored; "Clear filters" in the empty state clears all of them. `grid.getActiveAdvancedFilter()` gives the model without unfinished parts to send to a server with `manualFiltering`. Turn it off with `enableAdvancedFilter: false` on the grid or a column. It is part of the saved layout, listed in the side panel's filters panel, and sent to a Data Source as `advancedFilter` in `DataGridRowsRequest`.
- 865932d: Aggregations. Group Rows show each value column's Aggregation (TanStack's row aggregation): sum by default for number columns, or set `aggregationFn` to `"mean"` (Average), `"count"`, `"min"`, `"max"`, `"first"`, `"last"` and the other built-ins. Results are formatted with the column's data type (count as a plain number). `grandTotalRow: "top" | "bottom"` adds a grand-total row pinned under the header or to the bottom (`DataGridGrandTotalRow` / `DataGridGrandTotalCell` blocks, `DataGridBody grandTotalRow` slot). Users change a column's Aggregation from the column menu's Aggregation submenu (state `columnAggregation`, `onColumnAggregationChange`; column def `aggregationOptions`, data type `aggregations` choose what is offered). Register custom Aggregations, with an optional `merge` of subgroup results, a `label` and a result `dataType`, through the `aggregationFns` option and use them by name.
- eccfb04: `applyEditTransaction` now returns the Edit Transaction as it was stored.
- 1182b62: The first working Grid. `DataGrid` renders rows and column definitions and draws only the rows and columns on screen, in ARIA grid markup with row and column counts and positions. It is built from the new building blocks (`DataGridRoot`, `DataGridHeader`, `DataGridHeaderCell`, `DataGridBody`, `DataGridRow`, `DataGridCell`), which are built from the headless `useDataGrid` and `useDataGridVirtualizer` hooks (also on `/headless`). Columns take a `dataType` (text, number, currency, percent, date, datetime, boolean, select) that formats values for the user's locale, with `locale`, `formatOptions`, a per-column `format` and a `dataTypes` registry to override it.
- fdb1d80: Cell flash: set `enableCellFlash` (and optionally `cellFlashDuration`, default 500 ms) on a column to briefly highlight its cells when new rows change their value. The colour comes from the `--data-grid-cell-flash` theme variable; under reduced motion the highlight holds without fading. Headless: `cellFlashFeature`, `useCellFlash`, `column.getCanFlash()`, `column.getFlashDuration()`.
- f4e8524: Cell Ranges and a status bar. Drag across cells, Shift-click or press Shift+arrows (also with Ctrl/Cmd, Home/End and Page Up/Down) to select a Cell Range from the Focused Cell; Ctrl/Cmd-click or drag adds more ranges. Dragging past the edge scrolls the Grid, and ranges are drawn as one block across pinned columns and pinned rows (selection now follows the drawn row order when rows are pinned). Selected cells get `aria-selected`. The state is stock `cellSelection` (`state.cellSelection` / `onCellSelectionChange`). New: `DataGridStatusBar` block and `DataGrid statusBar` prop (count, sum, average, min and max; figures from one column use its format), `grid.getCellRangeSummary()`, `grid.getHasCellRange()`, `grid.extendCellRange(move)`, `grid.getCellRangeMoveForKey(event)`, `grid.getIsSelectingCellRange()`, text keys `statusBar*`, and the `CellSelectionState`, `CellSelectionRange`, `CellSelectionBounds` and `CellRangeSummary` types.
- e4b7f75: Cell right-click menu: right-click, Shift+F10 or the Menu key on a cell opens Copy, Copy with headers, Cut, Paste, Export, Pin row and Auto-size. Capabilities add items with `getCellMenuItems` on their feature; consumers add, remove or reorder them with `cellMenuItems`, replace the menu with `cellMenu`, or turn it off with `enableCellMenu: false`.
- 577a288: Validation: column `validate` runs instant or async checks on every edit. Invalid and pending cells show their state (`aria-invalid`, `aria-busy`, error mark), errors are announced, and they stay in the Draft and are left out of saves (`saveDraft()` returns them; `DataGridDraftActions` tells the user). Results of earlier edits are ignored.
- 378fbe9: Charts from selected cells. The `/charts` entry (needs the optional peer `recharts`) adds `DataGridChart`, which charts the selected Cell Range as bar, line, area, pie or scatter: the first selected text column names the points, each selected number column becomes a series, and colours come from the shadcn chart tokens (`--chart-1` to `--chart-8`; `theme.css` ships eight colours that stay distinct with color blindness). Users switch the chart type from its buttons (`type` / `defaultType` / `onTypeChange`, `types`); tooltips show values as the Grid formats them; right-to-left grids mirror the axes. Pass `cellSelection` to keep charting a range after the selection moves, `categoryColumnId` to pick the naming column, and `maxPoints` (default 1000) to cap the rows. `getCellRangeChartData(grid, options)` gives the same category, series and points as data. Importing the main entry still doesn't load recharts.
- 5a19aad: Add choice Cell Editors: `select` and `multiSelect` (options from the column's `editorOptions`; select columns now edit with `select`), `tags` (free-text values) and `createAsyncPickerCellEditor` (search-as-you-type options loaded as the user types).
- 2711028: `enablePagination` shows the rows of a Client Row Model in numbered pages, with the same page controls as `serverPaging`. Only the view is paged: ticked rows, selected columns and Cell Ranges carry across pages, and find, totals, formulas and exports cover every page. Find, undo and redo go to the page of their cell. The row being edited stays in view on every page until it is saved or cancelled. Changing page, with `serverPaging` too, now scrolls to the top of the new page. The status bar and page controls share one row when there is room.
- 823a27e: Copy, cut and paste Cell Ranges with Excel and Google Sheets: copies write tab-separated text and HTML (optionally with headers), pastes convert to each column's data type and report cells that fail, one value fills the selection, and a paste or cut is one undoable Edit Transaction.
- 5b67986: Dragging a column header now previews the whole column: the header plus the cells of the rendered rows, at the column's width and row heights, while the source column stays dimmed until the drop or cancel. Dragging a Column Group header previews all its columns.
- 14acfa6: Column Groups: nest column definitions (`columns: [...]`) to any depth and the header draws one level per depth, with `aria-colspan`/`aria-colindex` on group headers and `aria-rowindex` per level; shallower columns' headers fill the levels above them. Group headers follow the column window and pinning. A group with `collapsible: true` gets a Collapse/Expand button that switches between its `columnGroupShow: "expanded"` columns and its `columnGroupShow: "collapsed"` summary columns (without either, it keeps its first column); `initiallyCollapsed` starts it collapsed. Collapsing writes `columnVisibility`, so a controlled `state.columnVisibility` must hide the summary columns itself at first. Headless: `columnGroupFeature`, `column.getCanCollapseGroup()`, `getIsGroupCollapsed()`, `toggleGroupCollapsed()`, `getToggleGroupCollapsedHandler()`. Reordering keeps groups together: drag a group header to move all its columns, a column only moves within its own group, and `grid.moveColumn` accepts a group id and places a column dropped inside another group beside it.
- 5a53828: Column menu: every header gets a ⋮ button (shown on hover and focus, always on touch screens) and a right-click menu with sort ascending/descending, add to sort, clear sort, pin to start/end, unpin, auto-size this or all columns, and hide. Clicking the header name still sorts. `columnMenuTrigger` (`"both"` default, `"button"`, `"contextmenu"`, `"none"`) on the Grid or a column picks where it opens from; a focused header opens it with Shift+F10, the Menu key or Alt+Down. `columnMenuItems(items, { column, table })` adds, removes or reorders items, and the `columnMenu` slot (ready-made) or `<DataGridHeader columnMenu>` (blocks) replaces the whole menu. New blocks: `DataGridColumnMenu`, `DataGridColumnMenuItems`, `DataGridColumnMenuButton`. Headless: `columnMenuFeature`, `column.getColumnMenuTrigger()`, `column.getColumnMenuItems()`, `fitColumnToContent`, `fitColumnsToContent`; features add items by defining `getColumnMenuItems`. Header cells are now labelled by their content (the ⋮ button doesn't join the column's name) and lay out with inline flex.
- d0c2d78: Column pinning: pin columns to the start or end through `initialState`, controlled `state.columnPinning` / `onColumnPinningChange`, or `column.pin()`. Pinned areas stay in place while the middle scrolls sideways and only visible middle columns are drawn. The virtualizer lays columns out in display order and adds `scrollToColumn`, which never scrolls a column under a pinned area.
- 7e50956: Column reordering and hiding. Drag a header, or focus it and press space then the arrow keys, to move a column; a drop indicator shows where it lands. Hide and show columns through `columnVisibility` state or `column.toggleVisibility()`. Order and visibility can be controlled with `state` and `onColumnOrderChange` / `onColumnVisibilityChange`. Lock a column in place with `enableReordering: false`, turn reordering off with `enableColumnReordering: false`, and move columns from code with `grid.moveColumn(columnId, toIndex)`.
- 3ae1281: Whole columns can be selected as a Cell Range: with Ctrl+Space, or "Select column" in the column menu. Set `enableColumnSelection` to also select by clicking a header, or a column group's header for all its columns (Shift extends, Ctrl/Cmd adds or removes); sorting then moves to a button in the header. Selecting a selected column again unselects it. In code, use `column.select()` and `column.unselect()`. Ctrl+Space on a header used to add the column to the sort; Ctrl+Enter still does.
- e00bef0: Columns can be resized by dragging the header edge, within each column's `minSize` and `maxSize`, and double-clicking the edge fits the column to its on-screen content. Sizes are the stock `columnSizing` state, so `state.columnSizing` and `onColumnSizingChange` control them from outside; `enableColumnResizing` and a column's `enableResizing` turn resizing off. The handle is the new `DataGridColumnResizeHandle` block, which `DataGridHeaderCell` renders. A new `density` option (`"compact"`, `"normal"` or `"comfortable"`) sets row height, header height and cell padding across the Grid; `rowHeight` and `headerHeight` still override it.
- dc50b40: The Condition Filter's value input shows a placeholder with the column and condition, such as "Product doesn't contain…". Translate it with the `conditionFilterPlaceholder` text.
- 92eb955: Add the Condition Filter and quick search. Each column header has a filter button that opens a Condition Filter with conditions for the column's data type (text: contains, doesn't contain, equals, doesn't equal, starts with, ends with, empty, not empty; number and date: equals, doesn't equal, less than, less than or equal, greater than, greater than or equal, between, empty, not empty). Two conditions can be joined with AND or OR, and a filtered column's button is marked. The filter is a plain JSON `ConditionFilterModel` in TanStack's `columnFilters` state, so it can be controlled from outside or sent to a server. `quickSearch` on `DataGrid` (or the `DataGridQuickSearch` block) filters rows by the text every searchable column shows; `enableGlobalFilter: false` leaves a column out. Register filter types and conditions with the `filterTypes` option, and point a data type or column at one with `filterType`. New blocks: `DataGridConditionFilter`, `DataGridHeaderFilter`, `DataGridQuickSearch`.
- 05a7795: CSV export: `exportToCsv(grid, options)` and `downloadCsv(grid, options)` export all, visible or selected rows, as displayed or raw values, with hidden columns and Column Group header rows following the options. `DataGridCsvExportMenu` and the ready-made grid's `csvExport` prop offer it in the UI. The row and column rules (`getExportTable`, `getExportValue`) are shared for Excel export.
- 9f95e0d: New `DataWrangler` component in the `/wrangler` entry, for exploring and cleaning tabular data step by step. Column headers show missing and distinct values and a small chart; a data summary lists statistics for the table or one column. 25 operations (sort, filter, find and replace, change type, fill missing values, split text, one-hot encode, group by and more) preview what they add, remove or change before you apply them. Applied steps can be viewed, edited, removed, undone and redone, and are plain data you can save. The generated pandas code does the same as the steps. `parseCsv` reads a CSV file, `applyWranglerSteps` runs saved steps without UI, `useDataWrangler` holds the state for your own UI, and the `operations` prop takes your own operations.
- 201f47f: Detail Rows: set `renderDetailRow={({ row }) => ...}` to let rows expand an area underneath that shows any content, including another Grid. `getRowHasDetail` picks which rows have one, `detailToggleColumnId` picks the column with the expand button (first column by default), and the open rows are the stock `expanded` state. A Detail Row spans the visible width, stays in view while the Grid scrolls sideways, is measured with any row height mode, and counts in `aria-rowcount`/`aria-rowindex`. A Grid inside a Detail Row keeps its state (sorting, sizes and so on) when the row is closed or scrolled away. New block `DataGridDetailRow` and `DataGridBody`'s `detailRow` slot; `estimatedDetailRowHeight` sets the first guess. Headless: `detailRowFeature`, `grid.getHasDetailRows()`, `row.getHasDetailRow()`, `row.getIsDetailRowOpen()`, `cell.getIsDetailToggleCell()`.
- c1e9c27: Draft and batch saving: `editOwnership` (`controlled` or `uncontrolled`, where the Grid keeps a Draft over `data`) and `commitMode` (`immediate` or `batch`). Dirty Cells are marked on screen and with an accessible description; `grid.getDraftChanges()`, `saveDraft()` and `discardDraft()` work from code, `onSaveDraft` receives the saved changes, and the ready-made grid shows Save and Discard in batch Commit Mode (`DataGridDraftActions` block).
- c1132bc: Editing basics. Make a column editable with `editable: true` or `editable: (cell) => boolean`. Enter, F2, double-click or typing a character opens its Cell Editor (typing replaces the value); Enter and Tab save and move like Excel, Shift reverses, Escape cancels, and leaving the editor saves. Text and number Cell Editors are built in (`textCellEditor`, `numberCellEditor`, chosen by the column's data type; numbers follow `locale`). Custom editors use the same public interface: `cellEditor: { component }` with `GridCellEditorProps` (`cell`, `value`, `startKey`, `label`, `onValueChange`, `save({ value, move })`, `cancel()`). Each edit reaches the host through `onEditTransaction` as one Edit Transaction (`source`, and `rowId`, `columnId`, `oldValue`, `newValue` per change); `applyEditTransactionToRows` writes it into your rows. Headless: `cellEditingFeature` (`state.editingCell`, `grid.startEditing`, `saveEdit`, `cancelEdit`, `applyEditTransaction`, `cell.getCanEdit()`), `DataTypeDefinition.cellEditor` and `parse`, `parseLocaleNumber`. The Focused Cell now stays put when `data` changes (`autoResetCellSelection` defaults to false).
- ae8aea0: Excel export from the `/excel` entry: `exportToExcel`, `downloadExcel` and `createExcelWorkbook` write .xlsx files with typed values in Excel number formats that match the grid, column widths, frozen headers and start-pinned columns, Column Groups as merged headers, and Group Rows as outline levels. exceljs (optional peer) loads only when an export runs. The export menu is now `DataGridExportMenu` (`DataGridCsvExportMenu` stays as an alias) and offers Excel through its `excel` prop; the ready-made grid takes `excelExport`. Data types can declare `exportAs`, `intlOptions` and `excelFormat`.
- 44a7b41: Fill Handle: with `enableFillHandle`, drag the square on the last Cell Range's corner in any direction to copy values or continue number and date series. Cells that can't be edited are skipped, and each fill is one Edit Transaction (source `fill`) that undoes in one step.
- e1e5dff: Columns widen to fill the Grid when there is spare width and scroll sideways when there isn't. Columns that were resized, or sized through `columnSizing`, keep their width. `fillWidth: false` turns it off. The column resize handle is a thin line that shows while its header cell is hovered.
- 1b5ae14: Filter Row: `enableFilterRow` shows a row of compact filter inputs under the column headers. Each input suits the column's data type (text, number, date and datetime inputs, a select for booleans), writes the same Condition Filter as the column's filter menu and stays in sync with it; filters it can't edit (two conditions, Between) show as read-only text. Turn it off per column with `enableFilterRow: false`. It stays lined up with pinned and scrolled columns, and the keyboard reaches it between the headers and the rows (Enter or typing edits, Escape returns). New blocks `DataGridFilterRow` and `DataGridFilterRowCell` (`DataGridHeader filterRow` replaces the row), headless `filterRowFeature`, `column.getCanFilterRow()`, and `columnHeaderRowCount` on the virtualizer (`headerRowCount` now includes the Filter Row). The Condition Filter popup now follows filters set elsewhere.
- cac0eec: Find: Ctrl/Cmd+F in the Grid opens a find bar (`DataGridFind`, the Root's `find` slot) instead of the browser's find. Matching cells are highlighted, including rows and columns that are scrolled out of view; Enter / Shift+Enter (or the buttons) make the next or previous match the Focused Cell and scroll to it, and the match count is announced. State `find: { open, query }` is controllable with `onFindChange`; `enableFind: false` turns it off. Headless APIs: `openFind`, `closeFind`, `setFindQuery`, `getFindMatches`, `getFindMatchIndex`, `findNext`, `findPrevious`, `cell.getFindMatch()`.
- c47c942: Add the formula engine at `@prt-ts/advance-data-grid/formulas`. `createFormulaEngine()` holds cells by A1 address, evaluates formulas with arithmetic, comparison, `&`, cell and range references, and common functions (SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, COUNTIF, SUMIF, AVERAGEIF, IF, IFERROR, AND, OR, NOT, ROUND, ROUNDUP, ROUNDDOWN, CONCAT, LEN, LEFT, RIGHT, MID and more). Errors are `FormulaError` values such as `#DIV/0!`, `#VALUE!`, `#NAME?` and `#CYCLE!` for circular references. Custom functions can be passed in or registered. The entry has no React dependency and runs in server code.
- efab68b: Formulas in the Grid: columns with `enableFormulas` accept input starting with "=" (for example `=SUM(D1:D6)` or `=B1*C1`), show the result and recalculate when the cells they use change. Pass `formulas={createGridFormulas({ functions })}` from the `formulas` entry. References are stored by column id and row id, so they follow rows through sorting and filtering; the Cell Editor shows them as A1 references. Formula errors show on the cell with a message from the text table.
- e1e5dff: The ready-made grid draws its toolbar, Group Panel, side panel, status bar and page controls inside one bordered frame (`DataGridFrame`); `className` and `style` size that frame. The side panel opens from labelled tabs on its edge, and its columns panel shows Column Groups as a tree with a Pivot Mode switch and Row Groups and Values lists to drag columns into. The status bar shows the number of rows. `DataGridRoot` takes an `aside`.
- 9f229c1: Sorting: click a header to sort ascending, descending, then not at all; Shift-click adds columns. Headers show direction and sort order and expose them through `aria-sort` and an accessible description. Sort state can be controlled with `state.sorting` and `onSortingChange`, and turned off with `enableSorting` per column or for the whole Grid. `SortingState`, `ColumnSort`, `Updater` and `functionalUpdate` are re-exported.
- 99cf111: Excel-style keyboard navigation. Only the Focused Cell is in the tab order. Arrows, Tab and Shift+Tab, Home/End, Ctrl+Home/End, Page Up/Down and Ctrl+arrows move it, scrolling it into view and bringing focus back when it scrolls out and in again. The focused cell draws a 2px ring in the theme's `primary` colour. The Focused Cell lives in the stock TanStack `cellSelection` state, so `state.cellSelection` and `onCellSelectionChange` control it. The new headless `keyboardNavigationFeature` adds `grid.getFocusPosition()`, `grid.moveFocus(move)` and `grid.getFocusMoveForKey(event)`.
- 8f61911: Loading Skeleton and empty states. Set `loading` (and optionally `skeletonRowCount`) to draw the Loading Skeleton from the real columns: same widths and pinning, and each cell's kind (text, number, badge, checkbox, avatar) chosen by its data type or set per column with `skeleton` (a kind or a renderer); rows and cell padding follow the density, and the row selection column shows a checkbox skeleton. The grid is marked `aria-busy` and "Loading rows" is announced. `DataGridSkeletonRow` and `DataGridSkeletonCell` render a single placeholder row on their own, for rows that haven't loaded. With no rows the grid says "No rows"; when filters hide every row it says "No rows match the filters" with a Clear filters action. Replace either message with `emptyState` on `DataGrid` or `DataGridBody`, or use the `DataGridEmptyState` block. The built-in `filterFns` are now registered, and the headless API adds `getIsLoading`, `getEmptyReason`, `clearAllFilters` and `column.getSkeletonKind()`.
- daad443: Merged cells: columns can merge repeated values down rows (`spanRows`) and span columns by rule (`spanColumns`), using TanStack Table's cell spanning. Merged cells draw correctly with virtual scrolling, keep their label in view while scrolling through a long merge, and Cell Range selection and focus movement treat a merged cell as one.
- 5afcfc2: Multi-column sort with Ctrl/Cmd+click as well as Shift+click. The `multiSortModifier` Grid option picks which keys add to the sort (`"either"` by default, `"shift"`, `"ctrl"` or `"none"`), `maxMultiSortColCount` caps the sort columns, Shift/Ctrl/Cmd+Enter on a focused header adds to the sort, and sort changes are announced in a live region.
- 626e025: Pivot Mode in the browser. State `pivot: { enabled, columns, values }` (`state.pivot`, `onPivotChange`, saved in the layout) turns the pivot columns' values into Column Groups, one leaf per value column ("Sum of Units"), with each value column's Aggregation in the cells. Row groups are the usual `grouping`; only Group Rows show, or one total row when nothing is grouped. A Total column per value column (`pivotTotals: false` drops it) and a grand-total row (default in Pivot Mode with row groups) give the totals. Pivot columns come from all rows, so filtering doesn't move them, and only those in view are drawn. APIs: `grid.setPivot`, `resetPivot`, `getIsPivotMode`, `togglePivotMode`; `column.getCanPivot`, `getIsPivoted`, `togglePivoted`, `getIsPivotValue`, `togglePivotValue`, `getPivotResult`; column def `enablePivot: false`. Text keys `pivotTotal`, `pivotBlank`, `pivotValueHeader`.
- de671d9: Pivot panel: `DataGridPivotPanel` and the side panel's `"pivot"` panel build a pivot by dragging columns into row groups, column labels and values (or with each column's buttons from the keyboard), with an Aggregation picker per value column. Changes apply to the Grid at once through `grouping`, `pivot` and `columnAggregation`.
- 4125561: Popup Cell Editors: a Cell Editor with `placement: "popup"` opens next to the cell and keeps focus until it closes. New built-in editors `longText` (multi-line, Alt+Enter adds a line), `date`, `datetime` (typed in the user's locale, with a calendar) and `time` (typed or picked from half-hour slots). Date and datetime columns are now editable, a new `time` data type formats "HH:mm" values, and `parseLocaleDate`, `parseLocaleDateTime` and `parseLocaleTime` read typed or pasted text.
- b527d82: Right-to-left Grids and translatable text. `direction: "rtl"` mirrors the layout, the pinned areas, horizontal scrolling and column resizing (`grid.getDirection()` reports it). All built-in text (Yes/No, the sort order description, sparkline summaries, column move announcements and instructions, Tree Data expand/collapse buttons, sort change announcements, row selection checkbox names, loading and empty state messages, the CSV export menu) comes from a text table: pass `text` with any keys of `defaultDataGridText` to translate them; read the merged table with `grid.getText()`. `Sparkline` takes `text` too.
- 4f7f1f3: Row dragging: set `enableRowDragging` and `onRowMove` to let users reorder rows by a drag handle column, with a drop indicator and auto-scroll, or from the keyboard (focus a handle, space, up/down arrows, space). The grid reports each move as `{ rowId, targetRowId, fromIndex, toIndex }` (data indexes) and the host applies it, e.g. with `applyRowMove(data, move)`. Dragging is off while sorting, grouping or Tree Data is on. `getRowLabel` names rows in handles and announcements. Building blocks: `createRowDragColumn()`, `DataGridRowDragHandle`, `rowDragColumnId`; headless: `rowDraggingFeature`, `grid.getCanDragRows()`, `grid.moveRow(rowId, targetRowId)`, `row.getLabel()`.
- b7ebdc2: Row Editing Mode: `editMode="row"` opens editors for every editable cell of a row; saving checks each cell plus an optional `validateRow` and sends one Edit Transaction, cancelling restores the row. Adds `DataGridRowEditActions` and the `active` Cell Editor prop.
- b0bcea3: Row Grouping and the Group Panel. Set `groupPanel` on `DataGrid` (or pass `toolbar={<DataGridGroupPanel />}` to `DataGridRoot`) and drag headers into it, with the pointer or from the keyboard, to group rows; drag chips to reorder groups and remove them with their button. Group Rows show the group value and its row count, expand and collapse one at a time or all together, and expose their level and expanded state (the grid becomes a `treegrid`). Grouping is the stock `grouping` state (`state.grouping`, `onGroupingChange`, `initialState.grouping`, `column.toggleGrouping()`), plus `grid.groupByColumn(columnId, index?)`, `grid.getIsRowGrouping()` and `row.getGroupChildCount()` from the new `rowGroupingFeature`.
- aaec4ec: Row pinning: pin rows to the top or bottom through `rowPinning` state or `row.pin()`. Pinned rows stay visible while the rest scroll, line up with the columns, keep their place when sorted, and count in the grid's ARIA row positions.
- 3cbe7e5: Row selection: `enableRowSelection` adds a checkbox column to the ready-made grid (or add `createRowSelectionColumn()` yourself). Shift-click selects a range, and the header checkbox selects all rows or all rows matching the filter (`rowSelectAllScope`). Selection is keyed by row id, so it survives sorting and filtering, can be controlled through `state.rowSelection` / `state.rowSelectAll`, and is announced with `aria-selected` and `aria-multiselectable`. `grid.getRowSelectionModel()` describes the selection as row ids or as a scope minus excluded ids. Column filtering and sorting row models are now registered.
- 32d44c5: Save and restore the Grid's layout. `grid.getLayout()` returns column order, widths, visibility, pinning, sort, filters and grouping as plain JSON, and `grid.setLayout(layout)` puts it back. On the ready-made `DataGrid` (or `useDataGrid`), `initialLayout` restores a saved layout when the Grid is created and `onLayoutChange` receives the layout each time it changes, for saving to local storage or a server. Restoring skips columns that no longer exist. Capabilities add their own state to the layout through a `layoutState` entry on their feature.
- 64cc843: Add the Server Row Model with endless scrolling: pass a `dataSource` and the Grid loads blocks of rows (`serverBlockSize`, default 100) as the user scrolls, sending the current sort, filters and Quick Search. Rows not loaded yet show the Loading Skeleton, sort or filter changes clear the cache and ignore earlier responses, and failed blocks show an error with a retry. `createInMemoryDataSource` is exported for tests and demos.
- 3ddbe74: Server paging: `serverPaging` turns a Server Row Model into page-number mode. The Data Source gets one page at a time (`pageIndex`, `pageSize` on the request), paging state is the stock `pagination` slice (`state.pagination`, `onPaginationChange`, `initialState`), and a new sort, filter or Quick Search goes back to the first page. The ready-made grid shows `DataGridPagination` page controls (`pageSizeOptions` sets the rows-per-page choices).
- ae1929b: Pivot on the server: with a Data Source, requests carry `pivot` (pivot and value columns) and the value Aggregations, the Grid builds its pivot columns from the `pivotResultColumns` the Data Source returns, and changing pivot settings clears the cache. `createInMemoryDataSource` pivots too.
- c288128: Server Row Grouping and Aggregations. With a `dataSource`, Row Grouping happens on the server: each `DataGridRowsRequest` now carries `grouping` (the row-group columns), `groupKeys` (the path of the Group Row whose children are asked for, empty for the top level) and `aggregations` (Aggregation name by column). Above the last grouping level the server returns Group Rows shaped like data rows (the group column holds the group value, value columns hold the Aggregations) plus optional `childCounts`. Opening a Group Row loads its children in blocks with Loading Skeleton rows meanwhile; closing and reopening it uses the cache until sort, filters, grouping or Aggregations change. A failed child block shows the error and Retry under its group. `createInMemoryDataSource` groups and aggregates (built-ins plus an `aggregations` option). New APIs `grid.getServerRows()` (display order, holes for rows not loaded) and `grid.getServerBlockRange(index)`; `getServerTotalRowCount()` is the laid-out total once every open level knows its count.
- c48d660: Save edits through the Data Source: `dataSource.save` receives Edit Transactions in both Commit Modes, per-cell failures stay in the Draft marked with their error (`cell.getSaveError()`), and saved values update the cached rows without a refresh. `createInMemoryDataSource` gains `getRowId`, `checkSave` and `saveDelay`.
- dd1b5cf: Server select-all: with a Data Source the header checkbox offers "Select loaded rows" or "Select all matching rows". All matching is reported by `getRowSelectionModel()` as the filter plus excluded row ids, and rows in blocks loaded later arrive selected. New `grid.selectLoadedRows()`.
- 82ea4c1: Server Set Filter values. With a Server Row Model, a Data Source can implement `getSetFilterValues({ columnId, columnFilters, quickSearch, signal })` so Set Filter lists cover all rows, not just the loaded ones. The request carries the other columns' filters (the column's own is left out); the answer is a list of values, alone or as `{ value, label?, count? }`, shown in the order given and formatted with the column's data type when no label is given. The Set Filter shows "Loading values" while it waits and an error with Retry if the request fails (`column.getSetFilterValuesState()`, `column.retrySetFilterValues()`, `grid.subscribeSetFilterValues`). `createInMemoryDataSource` answers these requests and now applies Set Filter models to rows (`setFilterValuesDelay` option). `SetFilterEntry.count` is now optional.
- 3e71330: Add the Set Filter: `filter: "set"` on a column (the default for `select` columns) opens a list of the column's distinct values with row counts, search, select-all for the matches and a (Blanks) entry. Long lists draw only the visible entries. The filter model is `{ kind: "set", values }`; headless `column.getSetFilterEntries()` and `DataGridSetFilter` are exported, and stock column faceting is now registered.
- c26fd10: Add a side panel (`DataGrid sidePanel`, `DataGridSidePanel`) with a columns panel (search, show/hide, drag to reorder) and a filters panel listing the active filters, plus custom panels. Columns can declare their own filter UI with `filterUI`; the header filter popup and the filters panel both show it (`DataGridColumnFilter`).
- 41739c1: The open side panel can be resized by dragging its edge or from the keyboard, and keeps its width when it is closed and reopened. In the filters panel, "Clear filters" is now a × button with a tooltip, shown only while there are filters to clear. With both `quickSearch` and `advancedFilter`, the advanced filter is an icon button to the right of the search box (`DataGridAdvancedFilterButton iconOnly`).
- efc0760: Add currency, percent, checkbox, switch, rating and colour Cell Editors, and a `cellEditors` option to register a Cell Editor by name or replace a built-in one. Checkbox and switch cells toggle with Space or a click without opening an editor (`toggle` on `CellEditor`, `grid.saveCellValue`). Boolean columns are editable with a checkbox; pasted percentages with a % sign and amounts with a currency symbol parse (`parseLocalePercent`, `parseLocaleCurrency`).
- 1a66ed0: Smooth motion: while a row or column (or Column Group, or Group Panel chip) is dragged, the others step aside live to show where it will land, from the pointer and the keyboard; drops settle in place and Escape glides everything back. The row drag preview now shows the whole row. Rows glide after filter, grouping and expand/collapse (sorted rows jump straight to their places), new rows fade in, Detail Rows fade open, and columns (headers and cells together) glide when moved, pinned, unpinned or auto-sized. Only rendered rows animate and nothing animates while scrolling. New `animate` option (default `true`) on `DataGrid` and `DataGridRoot`; `prefers-reduced-motion: reduce` turns motion off too.
- 45cd2bc: The default theme has a blue accent, slate text and lightly tinted greys instead of pure black and grey, in light and dark. Selected rows are tinted with the primary color. Apps with their own shadcn tokens keep their colors.
- 06ed777: Add sparklines: `Sparkline` and `sparklineCell({ type: "line" | "bar" | "area" })` draw a cell's array of numbers as a small SVG trend chart, and the `sparkline` data type gives each one a text summary (also `summarizeSparkline` in `/headless`). Sparkline columns are not sortable unless the column sets `enableSorting: true`; a data type definition can set its own `enableSorting` default.
- c4598f1: `striped="columns"` or `striped="rows"` on `DataGrid` (and `DataGridRoot`) tints every other column or row. The color comes from the `--data-grid-stripe` theme variable.
- effb8f9: Tree Data: rows from `getSubRows` or a parent path (`getDataPath`) show as an expandable, indented tree (`role="treegrid"`, `aria-level`, `aria-expanded`). Filtering keeps the ancestors of matching rows. New `DataGridRowExpander` building block, `treeColumnId` option, `cell.getIsTreeCell()` and `grid.getIsTreeData()`.
- 5e18e1f: `undoRedo` on `DataGrid` shows Undo and Redo buttons above the grid; `DataGridHistoryActions` is the building block.
- 60a50b1: Undo and redo. Ctrl/Cmd+Z undoes the last Edit Transaction and Ctrl/Cmd+Shift+Z or Ctrl+Y redoes it, a whole transaction at a time (one paste or fill is one step); the Focused Cell moves to the first changed cell. Undo and redo send their own Edit Transactions with source `"undo"` / `"redo"` through `onEditTransaction`. Call `grid.undo()`, `grid.redo()`, `grid.getCanUndo()`, `grid.getCanRedo()` and `grid.clearEditHistory()` from code; `editHistoryDepth` (default 100, 0 turns it off) sets how far back undo goes, and a new edit clears the redo history. The history is the `editHistory` state slice (`state.editHistory` / `onEditHistoryChange`).
- bca872f: Variable row heights. `rowHeight` on `DataGrid`, `DataGridRoot` and `useDataGridVirtualizer` now takes a number (fixed), a function of the row (per row) or `"auto"` (measured from content, with `estimatedRowHeight` as the first guess and minimum). Measured rows keep the scroll position steady as they are measured. Columns opt into text wrapping with `wrapText: true` (`column.getWrapsText()`, from the new `columnTextWrapFeature`); other cells stay on one line. New type `DataGridRowHeight`.

### Patch Changes

- 6633a0a: The placeholder `DataGrid` now renders an empty element with the grid role and accepts `aria-label`, `aria-labelledby` and `className`.
- 45cd2bc: The drag handle and row checkbox columns can no longer be part of a Cell Range. They still take keyboard focus. A column of your own opts out with `enableCellSelection: false`.
- 4ae80f7: Expand buttons of Detail Rows and tree data now sit in the first data column by default, instead of covering the drag handles or checkboxes. With row grouping, group rows no longer open a Detail Row, and the rows inside a group keep their expand button.
- 2d870d3: Expanded rows (Detail Rows, groups and tree rows) stay open when `data` is replaced, for example after an edit or a row drag; set `autoResetExpanded` for the old behavior. Selected rows are highlighted in apps that import `shadcn/tailwind.css`, and keep the highlight under the pointer.
- 2e3421b: Scrolling large grids does much less work per frame: row positions are no longer recalculated for every row on each scroll, scrolling sideways redraws only the cells that change, and cells no longer check the whole row model for selections and find matches when there are none.
- eccfb04: Dragging the fill handle past the edge of the grid no longer jumps to the pinned rows, and fill now writes to every editable column, including those without a Cell Editor.
- f341d41: Final review fixes:
  
  - Draft and saved edits show in nested `accessorKey` ("a.b") and `accessorFn` columns.
  - With uncontrolled editing, a new `data` array keeps the Grid's saved edits. A saved edit is only dropped when the host changes that cell's value.
  - An inline `dataSource={{ getRows }}` no longer refetches on every render. To load from a different Data Source, call `grid.refreshServerRows()`.
  - New `features` option on `useDataGrid`: leave capabilities out of the headless hook. `aggregationFeature` always stays last.
  - New "Chart range" cell menu item when the ready-made grid gets `chart={DataGridChart}` from `/charts`. The chart shows below the grid.
  - New `DataGridToolbar` building block.
  - These now read the text table: filter buttons, the Condition Filter (its labels and condition names), the quick search box and the Column Group expand/collapse buttons. New `getConditionLabel` helper.
  - Keyboard:
    - Alt+ArrowLeft/Right on a focused header resizes its column.
    - Arrow keys wait on Server Row Model rows that haven't loaded instead of skipping them.
    - Tab in Row Editing Mode scrolls an out-of-view column into view.
  - Server filtering:
    - Data Source Set Filter values, the empty state and server select-all all take the Advanced Filter into account.
    - `refreshServerRows()` clears cached Set Filter values.
    - Server paging with grouping counts top-level Group Rows in the page range.
  - Saving or discarding the Draft clears the undo history.
  - Pasting a date with a month name ("Mar 4, 2024") reads it as a date.
  - Fill Handle:
    - Numbered text ("Item 1", "Item 2") continues as a series.
    - The grid auto-scrolls while dragging past its edge.
    - Ctrl/Cmd+D and Ctrl/Cmd+R fill the Cell Range down and right.
- eccfb04: Formulas pasted into a cell or typed in Row Editing Mode now keep pointing at the same rows and columns after sorting and reordering, as formulas typed in a cell already did.
- eccfb04: Paste no longer writes into cells hidden under a merged cell.
- 11b0f1e: Pinning and unpinning rows in a large grid no longer freezes the page in React development builds.
- e3b5e32: The row being edited, or holding the cell being edited, stays in view at the top or bottom edge while the Grid scrolls.
  
  Row Editing Mode:
  
  - Clicking a cell with a popup editor in the editing row opens the editor; before, only Tab did.
  - Checkboxes, switches and star ratings show their new value when clicked, instead of only after the row is saved.
  
  Clicking a row that is already in view no longer scrolls the Grid to fit its open Detail Row, so a double-click opens the editor.
  
  Scrolling sideways past the cell being edited no longer closes its editor and loses the typed text.
- eccfb04: Undoing a saved row edit now reverts every cell of the row instead of only the last one, and a cancelled row edit leaves nothing to undo. Undo and redo wait while a step touches the row being edited.
- eccfb04: With server-side rows, drafted and just-saved values now show in columns that read a nested `accessorKey` or use an `accessorFn`.
