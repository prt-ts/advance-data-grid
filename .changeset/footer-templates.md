---
"@prt-ts/advance-data-grid": minor
---

Draw the Grid's footer yourself: `statusBar` also takes a function, and the new `pagination` prop does the same for the page controls. Both get the numbers and the built-in pieces, so you can reorder, leave out or replace any of them. `<DataGridStatusBar>` and `<DataGridPagination>` take the same function as `children`.
