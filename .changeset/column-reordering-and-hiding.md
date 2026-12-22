---
"@prt-ts/advance-data-grid": minor
---

Column reordering and hiding. Drag a header, or focus it and press space then the arrow keys, to move a column; a drop indicator shows where it lands. Hide and show columns through `columnVisibility` state or `column.toggleVisibility()`. Order and visibility can be controlled with `state` and `onColumnOrderChange` / `onColumnVisibilityChange`. Lock a column in place with `enableReordering: false`, turn reordering off with `enableColumnReordering: false`, and move columns from code with `grid.moveColumn(columnId, toIndex)`.
