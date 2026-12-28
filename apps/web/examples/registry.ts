// Sidebar order. Groups without examples are not shown.
export const exampleGroups = [
  "Basics",
  "Data cleaning",
  "Columns",
  "Rows",
  "Cells",
  "Sorting and filtering",
  "Selection and ranges",
  "Editing",
  "Grouping and pivot",
  "Server data",
  "Export and charts",
  "Layout and language",
] as const

export type ExampleGroup = (typeof exampleGroups)[number]

export interface Example {
  slug: string
  title: string
  description: string
  group: ExampleGroup
}

/** Every example has a Fluent page, except charts, which are shadcn-only. */
export const hasFluentPage = (slug: string) => slug !== "charts"

export const examples: readonly Example[] = [
  {
    slug: "full-layout",
    group: "Basics",
    title: "Full layout",
    description:
      "Everything in one frame: a title and description, undo and redo, quick search and advanced filter on top, side tabs for columns, filters, saved views and properties, Help behind the ? button, cell and row editing with every kind of Cell Editor and a Fill Handle, columns selected by clicking their header, Detail Rows with a table and pie chart of monthly sales, and a status bar and page controls at the bottom. Columns widen to fill the space.",
  },
  {
    slug: "basic-grid",
    group: "Basics",
    title: "Basic grid",
    description:
      "100,000 sample orders with one column per data type, each formatted for your locale.",
  },
  {
    slug: "virtual-scrolling",
    group: "Basics",
    title: "Virtual scrolling",
    description:
      "100,000 rows × 100 columns. Only the rows and columns on screen are drawn.",
  },
  {
    slug: "borders-and-stripes",
    group: "Basics",
    title: "Borders and stripes",
    description:
      "A border around every cell, useful when the Grid is for editing. Turn it off for lines between rows only, or add striped rows or columns.",
  },
  {
    slug: "client-paging",
    group: "Basics",
    title: "Pagination",
    description:
      "10,000 orders in numbered pages. Ticked rows, columns and Cell Ranges stay selected from page to page: Shift-click on another page to extend a range. Search, find and the status bar totals cover every page.",
  },
  {
    slug: "header-templates",
    group: "Basics",
    title: "Your own header",
    description:
      "A title and description at the start of the bar above the Grid. The description follows the search. The Group Panel can go on its own line, or the example can place every piece itself.",
  },
  {
    slug: "footer-templates",
    group: "Basics",
    title: "Your own footer",
    description:
      "The row count, the figures and the page controls below the Grid are drawn by the example. Tick rows, search, or select a few numbers to see the footer follow. The rows-per-page box is the built-in one.",
  },
  {
    slug: "sorting",
    group: "Sorting and filtering",
    title: "Sorting",
    description:
      "Click a header to sort, Shift- or Ctrl/Cmd-click to sort by several columns. Pick the modifier and a column limit. The sort state is held outside the Grid.",
  },
  {
    slug: "data-wrangler",
    group: "Data cleaning",
    title: "Data Wrangler",
    description:
      "Clean messy sales step by step: see what is wrong, click a column to analyse it, preview an operation before you apply it, and edit earlier steps. Select rows or columns to remove, extract or transpose them. Open an object or a list in the Orders sheet to go into it. Open a CSV or Excel file to try your own data.",
  },
  {
    slug: "data-wrangler-nested",
    group: "Data cleaning",
    title: "Nested data",
    description:
      "Orders as an API returns them. Open a customer, the lines or a shipment inside the same grid, and search, filter and analyse what is in it. Enter goes in, Escape comes back, and the arrows move to the same field of the next order. Raw JSON opens in the Monaco editor.",
  },
  {
    slug: "data-wrangler-review",
    group: "Data cleaning",
    title: "Read-only review",
    description:
      "The Data Wrangler for looking, not changing: a frozen first column, colors by value, and rows under group headings. Reload to see the loading and empty states.",
  },
  {
    slug: "data-wrangler-workbook",
    group: "Data cleaning",
    title: "Workbook with saving",
    description:
      "Several sheets with their row counts and a dot for unsaved steps. Save, download or copy a sheet from its menu or with a right-click on its tab. One operation, Hide email names, is the example's own.",
  },
  {
    slug: "column-pinning",
    group: "Columns",
    title: "Column pinning",
    description:
      "Pin columns to the start or end. Pinned columns stay put while the middle scrolls sideways.",
  },
  {
    slug: "row-pinning",
    group: "Rows",
    title: "Row pinning",
    description:
      "Pin rows to the top or bottom. Pinned rows stay visible while the rest scroll and keep their place when sorted.",
  },
  {
    slug: "sparklines",
    group: "Cells",
    title: "Sparklines",
    description:
      "100,000 products with line, bar and area trend charts in cells. Each chart has a text summary for screen readers.",
  },
  {
    slug: "column-reordering",
    group: "Columns",
    title: "Column reordering and hiding",
    description:
      "Drag a header, or focus it and press space then the arrow keys, to move a column: the other columns, headers and cells, slide aside to show where it will land, and it settles there on drop. The Order column is locked. Tick boxes to show and hide columns.",
  },
  {
    slug: "cell-flash",
    group: "Cells",
    title: "Cell flash",
    description:
      "Live prices tick every 400 ms. Changed cells flash, each column with its own timing.",
  },
  {
    slug: "tree-data",
    group: "Rows",
    title: "Tree Data",
    description:
      "Rows with their own hierarchy, from sub-rows or a parent path. Expand, collapse and filter.",
  },
  {
    slug: "row-heights",
    group: "Rows",
    title: "Row heights",
    description:
      "Fixed, per-row and measured row heights. The Body column wraps its text.",
  },
  {
    slug: "column-sizing",
    group: "Columns",
    title: "Column sizing and density",
    description:
      "Drag a header edge to resize, double-click it to fit the content, and switch between compact, normal and comfortable density.",
  },
  {
    slug: "cell-ranges",
    group: "Selection and ranges",
    title: "Cell Ranges",
    description:
      "Drag, Shift-click or Shift+arrows to select a Cell Range, Ctrl/Cmd to add more, or Ctrl+Space for a whole column. The status bar sums up the selected cells; the ranges are held outside the Grid.",
  },
  {
    slug: "row-selection",
    group: "Selection and ranges",
    title: "Row selection",
    description:
      "Tick rows, Shift-click a range, or select all rows or all rows matching the filter. Click a header to re-sort: the selection is kept.",
  },
  {
    slug: "row-navigation",
    group: "Selection and ranges",
    title: "Rows that open",
    description:
      "For lists where each row opens something: click a row, or move with the arrow keys and press Enter. Right goes into the row's cells and Escape comes back. Space or the checkbox ticks a row without opening it.",
  },
  {
    slug: "loading-and-empty-states",
    group: "Basics",
    title: "Loading and empty states",
    description:
      "The Loading Skeleton copies the real columns while rows load. Clear messages show when there are no rows or none match the filters.",
  },
  {
    slug: "merged-cells",
    group: "Cells",
    title: "Merged cells",
    description:
      "Region, city and product merge down repeated values; subtotal rows span two columns. Scroll to see merges that start above the view.",
  },
  {
    slug: "remember-state",
    group: "Layout and language",
    title: "Coming back to the Grid",
    description:
      "Open an order, save it, and the Grid is as you left it: filters, search, sort, scroll position and focused cell. One prop turns it on.",
  },
  {
    slug: "saved-views",
    group: "Layout and language",
    title: "Saved views",
    description:
      "Save the current layout under a name, switch between views and star the one to open with. Views are kept in IndexedDB and load at the same time as the rows; if they fail, the Grid opens without them.",
  },
  {
    slug: "saving-layout",
    group: "Layout and language",
    title: "Saving and restoring layout",
    description:
      "Column order, widths, visibility, pinning, sort, filters and grouping are saved to local storage as you change them and come back on reload.",
  },
  {
    slug: "right-to-left",
    group: "Layout and language",
    title: "Right to left and translation",
    description:
      "An Arabic Grid laid out right to left, with its built-in text replaced through the text table.",
  },
  {
    slug: "csv-export",
    group: "Export and charts",
    title: "CSV export",
    description:
      "Export all, visible or selected rows to CSV, as displayed or raw, with or without hidden columns and Column Group headers. Preview the same export called from code.",
  },
  {
    slug: "excel-export",
    group: "Export and charts",
    title: "Excel export",
    description:
      "Export to .xlsx with typed, formatted values, column widths, Column Groups as merged headers and Group Rows as outline levels. exceljs loads only when you export, or write the sheet with a library you choose.",
  },
  {
    slug: "charts",
    group: "Export and charts",
    title: "Charts",
    description:
      "Select a Cell Range to chart it as bar, line, area, pie or scatter. The first text column names the points, each number column is a series, colours come from the chart tokens. recharts loads only from the /charts entry.",
  },
  {
    slug: "detail-rows",
    group: "Rows",
    title: "Detail Rows",
    description:
      "10,000 orders. Expand an order to see its lines in a nested Grid that keeps its own state.",
  },
  {
    slug: "filtering",
    group: "Sorting and filtering",
    title: "Condition Filter and quick search",
    description:
      "Filter each column with conditions that suit its data type, join two with AND or OR, or search every column at once.",
  },
  {
    slug: "find",
    group: "Sorting and filtering",
    title: "Find",
    description:
      "Press Ctrl/Cmd+F in the grid to find text in 100,000 orders, then step through the matches with Enter and Shift+Enter.",
  },
  {
    slug: "categorical-filters",
    group: "Sorting and filtering",
    title: "Filters per column",
    description:
      'Department, Office, Skills and Level list their own values to tick, set with filter: "set". Skills holds lists, so each skill is one option. The other columns keep the default Condition Filter.',
  },
  {
    slug: "set-filter",
    group: "Sorting and filtering",
    title: "Set Filter",
    description:
      "Tick the values to keep. Each list shows its values with row counts after the other filters, with search, select-all for the matches and a (Blanks) entry. Long lists draw only what is in view.",
  },
  {
    slug: "filter-row",
    group: "Sorting and filtering",
    title: "Filter Row",
    description:
      "Type under a header to filter 100,000 orders. Each input suits its column's data type, follows the column's filter menu, and stays lined up with pinned and scrolled columns.",
  },
  {
    slug: "advanced-filter",
    group: "Sorting and filtering",
    title: "Advanced Filter",
    description:
      "Combine conditions across columns with nested AND and OR groups. The state is held outside the Grid and can be saved and restored.",
  },
  {
    slug: "keyboard-navigation",
    group: "Basics",
    title: "Keyboard navigation",
    description:
      "Move through 100,000 orders with Excel's keys. One cell is in the tab order and focus follows it as it scrolls.",
  },
  {
    slug: "column-groups",
    group: "Columns",
    title: "Column Groups",
    description:
      "Headers over three levels: halves, quarters and months. Collapse a quarter to its total. Drag a group header to move its columns together; a month only moves within its quarter.",
  },
  {
    slug: "side-panel",
    group: "Columns",
    title: "Side panel",
    description:
      "A columns panel to search, show, hide and drag columns into order, a filters panel listing every active filter, and a custom panel. Status declares its own filter UI.",
  },
  {
    slug: "column-menu",
    group: "Columns",
    title: "Column menu",
    description:
      "Every column's actions from its header: a ⋮ button, right-click or Shift+F10 opens a menu to sort, pin, auto-size and hide. Choose where it opens from.",
  },
  {
    slug: "row-grouping",
    group: "Grouping and pivot",
    title: "Row grouping",
    description:
      "Drag headers into the Group Panel to group 50,000 orders. Drag chips to reorder groups, expand or collapse them all. The grouping is held outside the Grid.",
  },
  {
    slug: "group-tree",
    group: "Grouping and pivot",
    title: "Groups as a tree",
    description:
      "Applications grouped by department as a tree inside the first column, so groups take no columns of their own. Users choose “Make tree by this column” in the column menu.",
  },
  {
    slug: "aggregations",
    group: "Grouping and pivot",
    title: "Aggregations",
    description:
      "50,000 orders grouped by status and product, with subtotals on every Group Row and a grand-total row. Change a column's Aggregation from its column menu; Price uses a custom quantity-weighted average that merges subgroup results.",
  },
  {
    slug: "pivot-mode",
    group: "Grouping and pivot",
    title: "Pivot Mode",
    description:
      "50,000 orders as a pivot: row groups, pivot columns and value columns chosen with the controls, Column Groups per pivot value, a Total column and a grand-total row. Pivot by Ordered on to get hundreds of pivot columns; only the ones in view are drawn.",
  },
  {
    slug: "pivot-panel",
    group: "Grouping and pivot",
    title: "Pivot panel",
    description:
      "Build a pivot of 50,000 orders from the side panel: drag columns into row groups, column labels and values, or use each column's buttons from the keyboard. Pick each value's Aggregation from its chip.",
  },
  {
    slug: "row-dragging",
    group: "Rows",
    title: "Row dragging",
    description:
      "Drag rows by their handle, or move them from the keyboard: the other rows slide aside to show where the row will land. The host keeps the new order; dragging is off while sorted or grouped.",
  },
  {
    slug: "server-endless-scrolling",
    group: "Server data",
    title: "Server endless scrolling",
    description:
      "Rows load in blocks from a Data Source as you scroll, with the sort, filters and Quick Search sent along. Make the server slow or flaky to see the Loading Skeleton and retry.",
  },
  {
    slug: "server-set-filter",
    group: "Server data",
    title: "Server Set Filter values",
    description:
      "Set Filter lists come from the Data Source, so they cover all 200,000 rows and follow the other filters. Slow the values down or make them fail to see the loading and error states.",
  },
  {
    slug: "server-select-all",
    group: "Server data",
    title: "Server select-all",
    description:
      "Select the loaded rows, or every row matching the filter. All matching is sent as the filter plus the rows you cleared, and rows loaded later arrive selected.",
  },
  {
    slug: "server-paging",
    group: "Server data",
    title: "Server paging",
    description:
      "Pages with numbers instead of endless scrolling: the Data Source gets one page at a time. Paging state is controlled from outside, and a new sort or filter goes back to the first page.",
  },
  {
    slug: "server-row-grouping",
    group: "Server data",
    title: "Server row grouping",
    description:
      "100,000 orders grouped on the server: each request names the grouping columns and the open group's path, and the server sends the Aggregations. Open a group to load its children; close and reopen it to see the cache at work.",
  },
  {
    slug: "server-pivot",
    group: "Server data",
    title: "Server pivot",
    description:
      "100,000 orders pivoted on the server: requests carry the pivot and value columns, and the Grid builds its pivot columns from the result columns the server returns. Change the pivot to see the cache clear.",
  },
  {
    slug: "editing",
    group: "Editing",
    title: "Editing",
    description:
      "Edit cells like Excel with text and number Cell Editors. Some cells are read-only; each edit reaches the host as one Edit Transaction.",
  },
  {
    slug: "undo-redo",
    group: "Editing",
    title: "Undo and redo",
    description:
      "Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z or Ctrl+Y step through whole Edit Transactions, with buttons that call undo and redo from code and a settable history depth.",
  },
  {
    slug: "cell-editors",
    group: "Editing",
    title: "Cell Editors",
    description:
      "Currency, percent, checkbox, switch, rating and colour Cell Editors, and a custom editor registered by name.",
  },
  {
    slug: "popup-editors",
    group: "Editing",
    title: "Popup editors",
    description:
      "Long-text, date, date-time and time Cell Editors open in a popup next to the cell. Dates and times are typed and shown in the chosen locale; Enter, Tab and Escape work as in the cell.",
  },
  {
    slug: "formulas",
    group: "Editing",
    title: "Formulas",
    description:
      "Formula-enabled columns accept =SUM(D1:D6) or =B1*C1, show the result and recalculate when the cells they use change. References are stored by row id, so they survive sorting and filtering.",
  },
  {
    slug: "choice-editors",
    group: "Editing",
    title: "Choice editors",
    description:
      "Select, multi-select, a search-as-you-type picker that loads people from a slow fake server, and free-text tags. Every editor works from the keyboard.",
  },
  {
    slug: "draft-saving",
    group: "Editing",
    title: "Draft and batch saving",
    description:
      "Choose who owns the rows and when edits are saved. In batch Commit Mode the Grid keeps a Draft, marks Dirty Cells and offers Save and Discard.",
  },
  {
    slug: "server-saving",
    group: "Server data",
    title: "Saving to the server",
    description:
      "Edits are saved through the Data Source in either Commit Mode. Refused cells show the error and keep their Draft value.",
  },
  {
    slug: "validation",
    group: "Editing",
    title: "Validation",
    description:
      "Columns check edited values, instantly or with an async check. Invalid cells show their error, stay in the Draft and are left out of saves.",
  },
  {
    slug: "row-editing",
    group: "Editing",
    title: "Row editing",
    description:
      "Row Editing Mode opens every editable cell of a row, checks the cells and a row rule, and saves the row as one Edit Transaction.",
  },
  {
    slug: "fill-handle",
    group: "Editing",
    title: "Fill Handle",
    description:
      "Drag the square on a Cell Range's corner to copy values or continue number and date series; locked cells are skipped and each fill undoes in one step.",
  },
  {
    slug: "clipboard",
    group: "Editing",
    title: "Copy, cut and paste",
    description:
      "Copy Cell Ranges as tab-separated text and HTML, paste from Excel or Google Sheets with type conversion, fill a selection from one value, and cut that clears the source on paste.",
  },
  {
    slug: "cell-menu",
    group: "Cells",
    title: "Cell menu",
    description:
      "Right-click a cell, or press Shift+F10 or the Menu key, to copy, cut, paste, export, pin the row or auto-size. The host adds its own item and can hide the built-ins.",
  },
]

export function examplesByGroup() {
  return exampleGroups
    .map((group) => ({
      group,
      examples: examples.filter((example) => example.group === group),
    }))
    .filter(({ examples }) => examples.length > 0)
}
