# Grid props

<!-- Written by scripts/docs.mjs from the source. Run `npm run docs` to update it. -->

Everything `<DataGrid>` accepts. `useDataGrid` takes the same options, without the ones under [Layout and add-ons](#layout-and-add-ons).

The Grid also accepts the table options of [TanStack Table v9](https://tanstack.com/table/latest/docs/overview), such as `state`, `initialState`, `getRowId`, `getSubRows`, `enableRowSelection` and every `on…Change`.

## Layout and add-ons

| Prop | Type | What it does |
| --- | --- | --- |
| `title` | `DataGridTitleContent<TData>` | Shows a title at the start of the bar above the grid; a function gets the Grid and its row counts. It names the Grid when there is no `aria-label`. |
| `description` | `DataGridTitleContent<TData>` | Smaller text under the title; a function gets the Grid and its row counts. |
| `toolbar` | `DataGridToolbarTemplate<TData>` | Draws the content of the bar above the grid; `parts` has the built-in pieces. |
| `csvExport` | `boolean \| Omit< DataGridExportMenuProps<TData>, "grid" \| "children" \| "csv" \| "excel" >` | Shows a CSV export menu above the grid; an object sets its export options. |
| `excelExport` | `DataGridExcelExport<TData>` | Adds Excel downloads to the export menu, e.g. `downloadExcel` from the `/excel` entry. |
| `quickSearch` | `boolean` | Shows a quick search box above the grid. |
| `advancedFilter` | `boolean` | Shows an Advanced Filter button above the grid. |
| `undoRedo` | `boolean` | Shows Undo and Redo buttons above the grid. |
| `editActions` | `boolean` | Shows the Save and Cancel buttons of `editMode="row"` and `commitMode="batch"` above the grid; `false` when your app has its own. Default true. |
| `gridRef` | `Ref<DataGridInstance<TData, unknown>>` | The Grid, to call its methods from outside, e.g. `saveDraft()`. |
| `columnMenu` | `(context: DataGridColumnMenuContext<TData>) => ReactNode` | Replaces the column menu's content. |
| `cellMenu` | `(context: DataGridCellMenuContext<TData>) => ReactNode` | Replaces the cell menu's content. |
| `groupPanel` | `boolean` | Shows the Group Panel above the grid, under the `title` if there is one. |
| `statusBar` | `boolean \| DataGridStatusBarTemplate<TData>` | Shows the number of rows, and count, sum, average, min and max of the selected cells, below the grid; a function draws its content. |
| `sidePanel` | `boolean \| Omit<DataGridSidePanelProps<TData>, "grid">` | Shows the side panel beside the grid; an object sets its panels and open state. |
| `pageSizeOptions` | `number[]` | Rows-per-page choices of the page controls shown with `enablePagination` or `serverPaging`. |
| `pagination` | `DataGridPaginationTemplate<TData>` | Replaces the content of the page controls. |
| `chart` | `DataGridChartComponent<NoInfer<TData>>` | Adds "Chart range" to the cell menu, e.g. `DataGridChart` from the `/charts` entry; the chart shows below the grid. |
| `emptyState` | `(context: DataGridEmptyStateContext<TData>) => ReactNode` | Replaces the message shown when there are no rows or no rows match the filters. |
| `rowHeight` | `DataGridRowHeight<TData>` | Row height in pixels, a function per row, or automatic; the density's height when omitted. |
| `estimatedRowHeight` | `number` | First guess of an automatic row height, in pixels. |
| `estimatedDetailRowHeight` | `number` | First guess of a Detail Row's height, in pixels. |
| `headerHeight` | `number` | Height of a header row in pixels; the density's when omitted. |
| `animate` | `boolean` | Rows and columns glide when they move (filter, drags, expand, resize, pin; not sort); default true. Off with `prefers-reduced-motion`. |
| `striped` | `DataGridStripes` | Tints every other column or row, in the `--data-grid-stripe` color. |

## Advanced filter

| Prop | Type | What it does |
| --- | --- | --- |
| `enableAdvancedFilter` | `boolean` | Set `false` to turn the Advanced Filter off for every column. |
| `onAdvancedFilterChange` | `OnChangeFn<AdvancedFilterModel \| null>` | Receives changes to the `advancedFilter` state. |

## Aggregation

| Prop | Type | What it does |
| --- | --- | --- |
| `aggregationFns` | `AggregationFnRegistry` | Adds Aggregations or replaces built-in ones by name. |
| `grandTotalRow` | `GrandTotalRowPosition \| false` | Shows a grand-total row pinned to the top or bottom. |
| `onColumnAggregationChange` | `OnChangeFn<ColumnAggregationState>` | Receives changes to the `columnAggregation` state. |

## Cell editing

| Prop | Type | What it does |
| --- | --- | --- |
| `cellEditors` | `Record<string, CellEditor<TFeatures, TData, any>>` | Cell Editors by name, for columns and data types to name; replaces a built-in editor of the same name. |
| `editorIcons` | `"editing" \| "always"` | When cells show the icon of their popup editor: while they are edited (default), or `always`. |
| `onEditingCellChange` | `OnChangeFn<EditingCellState \| null>` | Receives changes to the `editingCell` state. |
| `onEditTransaction` | `(transaction: EditTransaction) => void` | Receives each Edit Transaction when it is saved; with controlled ownership the host applies it to its rows. |

## Cell formula

| Prop | Type | What it does |
| --- | --- | --- |
| `formulas` | `DataGridFormulas` | The formula engine, from `createGridFormulas` in the `/formulas` entry. |

## Cell menu

| Prop | Type | What it does |
| --- | --- | --- |
| `enableCellMenu` | `boolean` | Right-click, Shift+F10 and the Menu key open the cell menu. Default true. |
| `cellMenuItems` | `( items: CellMenuItem[], context: CellMenuContext<TFeatures, TData> ) => CellMenuItem[]` | Add, remove or reorder items: receives the items capabilities registered and returns the menu's items. |

## Cell Ranges

| Prop | Type | What it does |
| --- | --- | --- |
| `enableColumnSelection` | `boolean` | A click on a column's header selects the column as a Cell Range, and a button in the header sorts it. Default false: a click sorts. |

## Client paging

| Prop | Type | What it does |
| --- | --- | --- |
| `enablePagination` | `boolean` | Shows the rows of a Client Row Model in numbered pages (stock `pagination` state). Only the view is paged: selection, find, totals and exports cover every page. A Data Source pages with `serverPaging`. |

## Clipboard

| Prop | Type | What it does |
| --- | --- | --- |
| `copyHeaders` | `boolean` | Copies the column headers as the first row. Off by default. |
| `onPasteRejected` | `(rejected: PasteRejection[]) => void` | Receives the pasted cells that kept their value. |

## Column fill

| Prop | Type | What it does |
| --- | --- | --- |
| `fillWidth` | `boolean` | Widens columns to share spare width when the Grid is wider than its columns (default true). Columns the user or `columnSizing` sized keep their width. |

## Column menu

| Prop | Type | What it does |
| --- | --- | --- |
| `columnMenuTrigger` | `ColumnMenuTrigger` | Default `"both"`. |
| `columnMenuItems` | `( items: ColumnMenuItem[], context: ColumnMenuContext<TFeatures, TData> ) => ColumnMenuItem[]` | Add, remove or reorder items: receives the items capabilities registered and returns the menu's items. |

## Column reordering

| Prop | Type | What it does |
| --- | --- | --- |
| `enableColumnReordering` | `boolean` | `false` turns column reordering off for the whole grid. |

## Column text wrap

| Prop | Type | What it does |
| --- | --- | --- |
| `wrapText` | `boolean` | Wraps long text in every column without its own `wrapText`; rows grow to fit unless `rowHeight` is set. |

## Condition filter

| Prop | Type | What it does |
| --- | --- | --- |
| `filterTypes` | `FilterTypeRegistry` | Adds filter types or replaces built-in ones by name. |

## Data types and locale

| Prop | Type | What it does |
| --- | --- | --- |
| `locale` | `string` | BCP 47 locale for formatting; the user's locale when omitted. |
| `dataTypes` | `DataTypeRegistry` | Adds data types or replaces built-in ones by name. |

## Density

| Prop | Type | What it does |
| --- | --- | --- |
| `density` | `DataGridDensity` | Row height and cell padding across the Grid; `"normal"` when omitted. |

## Detail row

| Prop | Type | What it does |
| --- | --- | --- |
| `renderDetailRow` | `(context: DetailRowContext<TFeatures, TData>) => ReactNode` | Draws the Detail Row under an expanded row; setting it turns Detail Rows on. |
| `getRowHasDetail` | `(row: Row<TFeatures, TData>) => boolean` | Which rows have a Detail Row; every row when omitted. |
| `detailToggleColumnId` | `string` | The column that shows the expand button; the first visible data column that isn't grouped when omitted. |

## Direction

| Prop | Type | What it does |
| --- | --- | --- |
| `direction` | `DataGridDirection` | Text direction; `"rtl"` mirrors layout, pinning sides and horizontal scrolling. |

## Draft, validation and saving

| Prop | Type | What it does |
| --- | --- | --- |
| `editOwnership` | `EditOwnership` | `controlled` (default): the host applies saved Edit Transactions to `data`. `uncontrolled`: the Grid keeps them. |
| `commitMode` | `CommitMode` | `immediate` (default) saves each Edit Transaction; `batch` collects them in the Draft until it is saved. |
| `onEditDraftChange` | `OnChangeFn<EditDraftState>` | Receives changes to the `editDraft` state. |
| `onSaveDraft` | `(changes: CellChange[]) => void` | Receives the Draft's changes each time it is saved. |

## Fill handle

| Prop | Type | What it does |
| --- | --- | --- |
| `enableFillHandle` | `boolean` | Shows the Fill Handle on the last Cell Range. Off when omitted. |
| `onFillPreviewChange` | `OnChangeFn<CellSelectionBounds \| null>` | Receives changes to the `fillPreview` state. |

## Filter row

| Prop | Type | What it does |
| --- | --- | --- |
| `enableFilterRow` | `boolean` | Shows a Filter Row of compact filter inputs under the column headers. |

## Find

| Prop | Type | What it does |
| --- | --- | --- |
| `enableFind` | `boolean` | Ctrl/Cmd+F opens find; true when omitted. |
| `onFindChange` | `OnChangeFn<FindState>` | Receives changes to the `find` state. |

## Grid properties

| Prop | Type | What it does |
| --- | --- | --- |
| `propertyItems` | `( items: DataGridPropertyItem[], context: DataGridPropertyItemsContext ) => DataGridPropertyItem[]` | Add, remove or reorder the items of the Properties panel: receives the built-in ones that apply and returns the panel's items. |
| `onPropertiesChange` | `OnChangeFn<DataGridProperties>` | Receives changes to the `properties` state. |
| `fontSize` | `DataGridFontSize` | Text size of the headers and cells; `"medium"` when omitted. |
| `highlightRow` | `boolean` | Tints the row that has the focus. |
| `rowNumbers` | `boolean` | Adds a column that numbers the rows shown. |

## Group tree

| Prop | Type | What it does |
| --- | --- | --- |
| `groupLayout` | `GroupLayout` | `"tree"` shows the groups as a tree inside one column and hides the grouped columns; `"columns"` keeps a column for each. `"columns"` when omitted. Users switch in the column menu. |
| `stickyGroups` | `boolean` | Keeps the row of an open group, or of a parent in Tree Data, at the top while the rows under it scroll. `true` when omitted. |

## Help

| Prop | Type | What it does |
| --- | --- | --- |
| `disableHelp` | `boolean` | Takes Help away: its button in the side panel, and Ctrl/Cmd+/. The Grid's other shortcuts keep working. Default false. |
| `helpTopics` | `(topics: DataGridHelpTopic[]) => DataGridHelpTopic[]` | Add, replace, translate or remove Help topics: receives the built-in ones for what this Grid can do and returns the ones to show. |
| `onHelpOpenChange` | `OnChangeFn<boolean>` | Receives changes to the `helpOpen` state. |

## Keyboard navigation

| Prop | Type | What it does |
| --- | --- | --- |
| `enterDirection` | `EnterDirection` | Where Enter goes after an edit, and on a cell that can't be edited: `row` (default) to the next cell, `column` to the cell below. Shift+Enter goes back. |

## Loading skeleton

| Prop | Type | What it does |
| --- | --- | --- |
| `loading` | `boolean` | Shows the Loading Skeleton in place of rows. |
| `skeletonRowCount` | `number` | Skeleton rows drawn while loading; 30 when omitted. |

## Multi sort modifier

| Prop | Type | What it does |
| --- | --- | --- |
| `multiSortModifier` | `MultiSortModifier` | `"either"` (Shift or Ctrl/Cmd) when omitted; `"none"` turns multi-sort off. |

## Pivot mode

| Prop | Type | What it does |
| --- | --- | --- |
| `onPivotChange` | `OnChangeFn<PivotState>` | Receives changes to the `pivot` state. |
| `pivotTotals` | `boolean` | Adds a total column per value column after the pivot columns (default true). |

## Remember state

| Prop | Type | What it does |
| --- | --- | --- |
| `rememberState` | `string \| DataGridRememberState \| false` | Brings the user back to where they were when they leave the page and return in the same browser tab: filters, search, sort, layout, page, open groups, scroll position and focused cell. Give each Grid its own key. Kept in the browser's IndexedDB and used once, within 30 minutes. |

## Row dragging

| Prop | Type | What it does |
| --- | --- | --- |
| `enableRowDragging` | `boolean` | Shows a drag handle column and lets users reorder rows. Off while sorting, grouping or Tree Data is on. |
| `onRowMove` | `(move: DataGridRowMove) => void` | Called when the user moves a row; update `data` (e.g. with `applyRowMove`) to keep the new order. |
| `getRowLabel` | `(row: TData) => string` | Text that names a row in drag handles and announcements (default: its first data cell). |

## Row editing

| Prop | Type | What it does |
| --- | --- | --- |
| `editMode` | `EditMode` | `cell` (default) or `row`: Row Editing Mode. |
| `validateRow` | `RowValidator<TData>` | Row Editing Mode: checked on save after every cell is valid. |
| `onEditingRowChange` | `OnChangeFn<EditingRowState \| null>` | Receives changes to the `editingRow` state. |

## Row navigation

| Prop | Type | What it does |
| --- | --- | --- |
| `navigationMode` | `NavigationMode` | `"row"` makes the row the thing to focus and click, for lists whose rows open something. It turns off Cell Ranges, the Fill Handle and editing. Default `"cell"`. |
| `onRowActivate` | `(row: Row<TFeatures, TData>, event: RowActivateEvent) => void` | Called when the user clicks a row or presses Enter on it, with `navigationMode="row"`. Controls in the row keep their own clicks, and Group Rows open or close instead. |

## Row selection

| Prop | Type | What it does |
| --- | --- | --- |
| `rowSelectAllScope` | `RowSelectAllScope` | What the header checkbox selects; `"filtered"` when omitted. |
| `onRowSelectAllChange` | `OnChangeFn<RowSelectAllState>` | Receives changes to the `rowSelectAll` state. |

## Saved layout

| Prop | Type | What it does |
| --- | --- | --- |
| `initialLayout` | `DataGridLayout \| null` | Layout restored when the Grid is created (read once); controlled slices ignore it. |
| `onLayoutChange` | `(layout: DataGridLayout) => void` | Called with the whole layout whenever a part of it changes. |

## Saved views

| Prop | Type | What it does |
| --- | --- | --- |
| `getViews` | `() => DataGridViews \| null \| undefined \| Promise<DataGridViews \| null \| undefined>` | Loads the saved views when the Grid is created, and again on a retry. `<DataGrid>` shows its skeleton until then and opens with the default view, or with its original layout if this fails; rows load meanwhile. |
| `viewsTimeout` | `number` | Milliseconds the Grid waits for `getViews` before it opens with its original layout; default 5000, `Infinity` for no limit. Views that arrive later are listed, not applied. |
| `setViews` | `(views: DataGridViews) => void \| Promise<void>` | Stores all the views after they change; changes made while it runs go together in one more call; users can't save views without it. |

## Server Row Model

| Prop | Type | What it does |
| --- | --- | --- |
| `dataSource` | `DataGridDataSource<TData>` | Backs the Grid with a Server Row Model: rows load in blocks as the user scrolls. |
| `serverBlockSize` | `number` | Rows per block; 100 when omitted. |
| `serverPaging` | `boolean` | Pages with numbers instead of endless scrolling: one page loads at a time (stock `pagination` state). |

## Text

| Prop | Type | What it does |
| --- | --- | --- |
| `text` | `Partial<DataGridText>` | Replaces built-in text, e.g. for translation; missing keys stay English. |

## Tree data

| Prop | Type | What it does |
| --- | --- | --- |
| `getDataPath` | `(row: TData) => ReadonlyArray<string>` | Tree Data from a parent path: each row's path from the root, ending with its own key. |
| `treeColumnId` | `string` | The column that shows the tree, also of groups with `groupLayout="tree"`; the first visible data column that isn't grouped when omitted. |

## Undo and redo

| Prop | Type | What it does |
| --- | --- | --- |
| `onEditHistoryChange` | `OnChangeFn<EditHistoryState>` | Receives changes to the `editHistory` state. |
| `editHistoryDepth` | `number` | How many Edit Transactions undo can go back; 0 turns undo and redo off. Default 100. |
