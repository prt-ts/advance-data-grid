/** Shared tests the Fluent Grid can't pass yet, by the ticket or stage of #63 that will fix them. "*" is every test in the file. */
export const notYetPassing: Record<string, Record<string, string[]>> = {
  "#77 Column headers": {
    "column-drag-preview.test.tsx": ["*"],
    "column-selection.test.tsx": ["resizing a column doesn't select it"],
    "column-sizing.test.tsx": [
      "dragging a header edge resizes the column within its min and max widths and does not move it",
      "double-clicking a header edge fits the column to its on-screen content",
      "column sizes can be controlled from outside",
      "dragging a header edge onto the next header resizes instead of starting a column move",
      "double-clicking a header edge fits the column in a Tree Data grid too",
      "while a column is resized the ones before it stay put and the ones after it fill the rest",
      "the resize handle shows while its header cell is hovered",
    ],
    "text-and-direction.test.tsx": [
      "in a right-to-left grid, dragging a header's left edge to the left widens the column",
    ],
  },
  "#78 Selection and keyboard": {
    "column-menu.test.tsx": ["the row selection column has no column menu"],
    "control-columns.test.tsx": [
      "control cells still take focus, and Shift+arrows select nothing there",
    ],
    "csv-export.test.tsx": [
      "row selection and other value-less columns are not exported",
    ],
    "keyboard-navigation.test.tsx": [
      "Page Down and Page Up move by one page of rows and keep the cell in view",
      "Space on a focused selection cell or header ticks its checkbox",
    ],
    "row-selection.test.tsx": [
      "a row's checkbox selects it and the consumer receives its id",
      "Shift-click selects the range from the last clicked row",
      "the header checkbox selects every row matching the filter, then clears",
      "with the all scope the header checkbox also selects rows the filter hides",
      "selection is kept by row id through sorting and filtering",
      "selection set from outside shows in the grid and the header is mixed",
      "the selection model reads as all matching the filter minus exclusions",
      "picking rows one by one gives a model of row ids",
      "a custom row slot re-renders when its row's selection changes",
    ],
    "text-and-direction.test.tsx": [
      "row selection checkboxes are named from the text table",
    ],
  },
  "#79 Loading, empty states, row layout and right-to-left": {
    "density.test.tsx": [
      "density compact sets row height 28, header height 32 and cell padding 8px",
      "density undefined sets row height 36, header height 40 and cell padding 12px",
      "density normal sets row height 36, header height 40 and cell padding 12px",
      "density comfortable sets row height 48, header height 52 and cell padding 16px",
      "explicit row and header heights override the density",
    ],
    "empty-states.test.tsx": ["*"],
    "loading-skeleton.test.tsx": [
      "the Loading Skeleton copies the real column widths and pinning, and data replaces it without a shift",
      "each skeleton cell follows its column's data type and can be overridden per column",
      "a single skeleton row can stand in for a row that hasn't loaded",
      "the Loading Skeleton follows compact density",
      "the Loading Skeleton follows comfortable density",
      "the row selection column draws a checkbox skeleton",
    ],
    "row-heights.test.tsx": [
      "measured rows grow to fit a wrapping column's text",
    ],
    "row-pinning.test.tsx": [
      "pinned rows scroll sideways with the columns and line up with them",
      "pinned rows take their height from rowHeight and the scrolling rows start below them",
    ],
    "striped.test.tsx": [
      "striped columns tint every other column",
      "a hidden column doesn't break the stripes",
      "striped rows tint every other row, pinned cells included, and keep the selection color",
    ],
    "text-and-direction.test.tsx": [
      "in a right-to-left grid, start-pinned columns stick to the right and end-pinned to the left",
      "loading and empty states speak the grid's language",
      "the no-matches state and its clear button are translated",
    ],
  },
  "Stage 3: Editing": {
    "cell-editing.test.tsx": [
      "Ctrl/Cmd+F in an open Cell Editor is left to the browser and doesn't open Find",
    ],
    "client-paging.test.tsx": [
      "the row being edited stays in view on other pages, and saves there",
    ],
  },
  "Stage 4: Filters and panels": {
    "advanced-filter.test.tsx": [
      "a row shows only when it passes the column filters, Quick Search and the Advanced Filter",
      "Clear filters in the empty state clears the Advanced Filter too",
      "users build nested AND/OR groups across columns and the consumer receives the model",
      "the builder can be used fully from the keyboard",
    ],
    "cell-menu.test.tsx": ["*"],
    "cell-ranges.test.tsx": [
      "the status bar sums up the selected cells",
      "figures from one column use its format, and Cell Ranges can be set from outside",
      "Find matches stay highlighted inside a selected Cell Range",
    ],
    "client-paging.test.tsx": [
      "the page controls move through the rows",
      "another page starts at its top",
      "ticked rows stay ticked on other pages, and select all ticks every page",
      "Shift-click on the tick box of another page ticks the rows between",
      "Shift-click on another page extends the Cell Range, and copy takes it all",
      "find opens the page of the match",
      "the status bar and page controls share one row, and stack when narrow",
    ],
    "condition-filter.test.tsx": [
      "two conditions combine with AND or OR",

      "Clear removes the column's filter",
      "quick search keeps rows where a searchable column shows the text",
      "quick search matches the displayed text and can be controlled from outside",
      "custom filter types and conditions can be registered",
      "typing in a header's filter neither sorts nor moves the column",
    ],
    "data-grid.test.tsx": [
      "the toolbar building block matches the ready-made grid's toolbar",
    ],
    "filter-row.test.tsx": [
      "typing in the Filter Row filters the column and the consumer receives a Condition Filter",
      "the Filter Row and the column's filter menu show the same filter",
      "Filter Row inputs suit each column's data type",
      "a filter the Filter Row can't edit shows as read-only text",
      "the Filter Row can be turned off per column",
      "the Filter Row stays aligned with pinned and scrolled columns",
      "the keyboard reaches the Filter Row between the headers and the rows",
      "a Set Filter shows in the Filter Row as how many values it keeps",
      "with Column Groups the keyboard moves through every header row, then the Filter Row, then the rows",
    ],
    "find.test.tsx": ["*"],
    "grid-frame.test.tsx": ["*"],
    "server-paging.test.tsx": ["*"],
    "server-row-model.test.tsx": [
      "Find steps to a match below rows that are not loaded",
    ],
    "server-set-filter.test.tsx": [
      "the values follow the other columns' filters, and ticking sends a Set Filter to the Data Source",
      "the values follow the Advanced Filter, and the grid says no rows match it",
    ],
    "set-filter.test.tsx": [
      "the Set Filter lists each distinct value with its count, and unticking one hides its rows",
      "search narrows the list and select-all applies only to the matching values",
      "empty values share one (Blanks) entry that filters like any other value",
      "a saved layout brings back a Set Filter",
      "a long value list draws only the entries in view",
    ],
    "side-panel-resize.test.tsx": ["*"],
    "side-panel.test.tsx": ["*"],
    "text-and-direction.test.tsx": [
      "filter buttons, the Condition Filter, quick search and Column Group toggles are translated",
    ],
  },
  "Stage 5: Structure and server": {
    "aggregations.test.tsx": [
      "a grand-total row pinned to the bottom totals every value column over the filtered rows",
      "the bottom grand-total row stays at the bottom of the viewport while rows scroll",
      "a grand-total row pinned to the top sits under the header, and Group Rows keep their Aggregations",
      "custom Aggregations registered by name merge subgroup results and can be chosen in the menu",
      "built from blocks, the grand-total row takes custom cells and the totals reach the consumer",
    ],
    "cell-ranges.test.tsx": [
      "the grand-total row stays out of Cell Ranges, the status bar and Find",
    ],
    "control-columns.test.tsx": [
      "dragging over drag handles and tick boxes selects no cells",
    ],
    "detail-rows.test.tsx": [
      "expanding a row draws its Detail Row underneath and moves the next row down",
      "only rows with a detail can expand, and open Detail Rows count as rows",
      "a nested Grid in a Detail Row keeps its own state through collapsing and scrolling",
      "opening a Detail Row leaves the rows above it, and the row itself, where they were",
      "rows closed while scrolled away take back their own height",
      "a Detail Row spans the visible width and stays in view while the grid scrolls sideways",
      "building blocks draw Detail Rows through the Body's detail slot",
      "pinned rows have no Detail Row",
      "with drag handles and checkboxes the expand button sits in the first data column",
      "group rows have no Detail Row; the rows in them do",
      "open Detail Rows stay open when the data is replaced",
    ],
    "keyboard-navigation.test.tsx": [
      "navigation skips Detail Rows and leaves keys in a nested Grid to it",
    ],
    "motion.test.tsx": [
      "while a row is moved from the keyboard the other rows already show the order it would make, and Escape puts them back",
      "a dropped row stays where the drag showed it",
      "the row drag preview shows the whole row at the grid's column widths",
    ],
    "pivot-mode.test.tsx": [
      "Pivot Mode turns the pivot column's values into Column Groups of value columns",
    ],
    "pivot-panel.test.tsx": ["*"],
    "row-dragging.test.tsx": ["*"],
    "row-grouping.test.tsx": [
      "dragging headers into the Group Panel groups rows; chips reorder and remove groups",
      "expand all and collapse all open and close every Group Row at every level",
      "a header can be dropped on the Group Panel from the keyboard, even when columns can't be reordered",
      "grouping set from code drives the grid, built from blocks",
    ],
    "server-row-grouping.test.tsx": [
      "opening a Group Row shows skeleton rows while its children load, then the children",
      "a Group Row whose children fail to load shows the error under it, and Retry loads them",
      "server paging pages through top-level Group Rows; an open group shows all its children",
    ],
    "server-row-model.test.tsx": [
      "scrolling shows the Loading Skeleton for rows not loaded and fetches their block",
      "a failed block shows an error with a retry that loads it again",
      "a Data Source with no matching rows shows the empty state",
    ],
    "server-select-all.test.tsx": ["*"],
  },
  "Stage 6: Remaining parts": {
    "csv-export.test.tsx": [
      "the ready-made grid's export menu downloads the selected rows",
      "the export menu block works beside a hand-built grid with raw values",
      "the export menu's text comes from the text table",
    ],
    "data-wrangler.test.tsx": ["*"],
    "excel-export.test.tsx": [
      "the ready-made grid's export menu downloads an Excel file",
      "the export menu block offers CSV and Excel beside a hand-built grid",
    ],
    "refs.test.tsx": [
      "a ref on each building block gets its element, and null when it unmounts",
      "a ref works on the parts that only show in some states",
    ],
    "sparkline.test.tsx": ["*"],
    "text-and-direction.test.tsx": [
      "sparkline summaries come from the text table",
    ],
  },
}
