---
"@prt-ts/advance-data-grid": minor
---

The first working Grid. `DataGrid` renders rows and column definitions and draws only the rows and columns on screen, in ARIA grid markup with row and column counts and positions. It is built from the new building blocks (`DataGridRoot`, `DataGridHeader`, `DataGridHeaderCell`, `DataGridBody`, `DataGridRow`, `DataGridCell`), which are built from the headless `useDataGrid` and `useDataGridVirtualizer` hooks (also on `/headless`). Columns take a `dataType` (text, number, currency, percent, date, datetime, boolean, select) that formats values for the user's locale, with `locale`, `formatOptions`, a per-column `format` and a `dataTypes` registry to override it.
