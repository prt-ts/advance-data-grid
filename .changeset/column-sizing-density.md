---
"@prt-ts/advance-data-grid": minor
---

Columns can be resized by dragging the header edge, within each column's `minSize` and `maxSize`, and double-clicking the edge fits the column to its on-screen content. Sizes are the stock `columnSizing` state, so `state.columnSizing` and `onColumnSizingChange` control them from outside; `enableColumnResizing` and a column's `enableResizing` turn resizing off. The handle is the new `DataGridColumnResizeHandle` block, which `DataGridHeaderCell` renders. A new `density` option (`"compact"`, `"normal"` or `"comfortable"`) sets row height, header height and cell padding across the Grid; `rowHeight` and `headerHeight` still override it.
