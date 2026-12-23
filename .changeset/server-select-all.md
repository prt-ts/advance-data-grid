---
"@prt-ts/advance-data-grid": minor
---

Server select-all: with a Data Source the header checkbox offers "Select loaded rows" or "Select all matching rows". All matching is reported by `getRowSelectionModel()` as the filter plus excluded row ids, and rows in blocks loaded later arrive selected. New `grid.selectLoadedRows()`.
