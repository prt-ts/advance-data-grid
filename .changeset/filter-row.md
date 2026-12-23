---
"@prt-ts/advance-data-grid": minor
---

Filter Row: `enableFilterRow` shows a row of compact filter inputs under the column headers. Each input suits the column's data type (text, number, date and datetime inputs, a select for booleans), writes the same Condition Filter as the column's filter menu and stays in sync with it; filters it can't edit (two conditions, Between) show as read-only text. Turn it off per column with `enableFilterRow: false`. It stays lined up with pinned and scrolled columns, and the keyboard reaches it between the headers and the rows (Enter or typing edits, Escape returns). New blocks `DataGridFilterRow` and `DataGridFilterRowCell` (`DataGridHeader filterRow` replaces the row), headless `filterRowFeature`, `column.getCanFilterRow()`, and `columnHeaderRowCount` on the virtualizer (`headerRowCount` now includes the Filter Row). The Condition Filter popup now follows filters set elsewhere.
