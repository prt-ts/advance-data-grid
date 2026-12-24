---
"@prt-ts/advance-data-grid": patch
---

A `ref` on a building block no longer replaces the Grid's own. Before, a `ref` on `DataGridHeaderCell`, `DataGridRowDragHandle` or `DataGridGroupPanel` stopped drag and drop, and one on `DataGridRoot`, `DataGridEmptyState`, `DataGridSelectAllCheckbox` or `DataGridAdvancedFilter` broke scrolling, sizing, menus or focus.
