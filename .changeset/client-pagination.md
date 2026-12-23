---
"@prt-ts/advance-data-grid": minor
---

`enablePagination` shows the rows of a Client Row Model in numbered pages, with the same page controls as `serverPaging`. Only the view is paged: ticked rows, selected columns and Cell Ranges carry across pages, and find, totals, formulas and exports cover every page. Find, undo and redo go to the page of their cell. The row being edited stays in view on every page until it is saved or cancelled. Changing page, with `serverPaging` too, now scrolls to the top of the new page. The status bar and page controls share one row when there is room.
