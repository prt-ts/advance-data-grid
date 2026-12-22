---
"@prt-ts/advance-data-grid": minor
---

Variable row heights. `rowHeight` on `DataGrid`, `DataGridRoot` and `useDataGridVirtualizer` now takes a number (fixed), a function of the row (per row) or `"auto"` (measured from content, with `estimatedRowHeight` as the first guess and minimum). Measured rows keep the scroll position steady as they are measured. Columns opt into text wrapping with `wrapText: true` (`column.getWrapsText()`, from the new `columnTextWrapFeature`); other cells stay on one line. New type `DataGridRowHeight`.
