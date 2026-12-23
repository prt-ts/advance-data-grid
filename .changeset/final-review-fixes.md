---
"@prt-ts/advance-data-grid": patch
---

Final review fixes:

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
