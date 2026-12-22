---
"@prt-ts/advance-data-grid": minor
---

Loading Skeleton and empty states. Set `loading` (and optionally `skeletonRowCount`) to draw the Loading Skeleton from the real columns: same widths and pinning, and each cell's kind (text, number, badge, checkbox, avatar) chosen by its data type or set per column with `skeleton` (a kind or a renderer). The grid is marked `aria-busy` and "Loading rows" is announced. `DataGridSkeletonRow` and `DataGridSkeletonCell` render a single placeholder row on their own, for rows that haven't loaded. With no rows the grid says "No rows"; when filters hide every row it says "No rows match the filters" with a Clear filters action. Replace either message with `emptyState` on `DataGrid` or `DataGridBody`, or use the `DataGridEmptyState` block. Column filtering (`columnFilteringFeature`, filtered row model, built-in filter fns) is now registered, and the headless API adds `getIsLoading`, `getEmptyReason`, `clearAllFilters` and `column.getSkeletonKind()`.
