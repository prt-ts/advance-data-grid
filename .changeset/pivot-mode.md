---
"@prt-ts/advance-data-grid": minor
---

Pivot Mode in the browser. State `pivot: { enabled, columns, values }` (`state.pivot`, `onPivotChange`, saved in the layout) turns the pivot columns' values into Column Groups, one leaf per value column ("Sum of Units"), with each value column's Aggregation in the cells. Row groups are the usual `grouping`; only Group Rows show, or one total row when nothing is grouped. A Total column per value column (`pivotTotals: false` drops it) and a grand-total row (default in Pivot Mode with row groups) give the totals. Pivot columns come from all rows, so filtering doesn't move them, and only those in view are drawn. APIs: `grid.setPivot`, `resetPivot`, `getIsPivotMode`, `togglePivotMode`; `column.getCanPivot`, `getIsPivoted`, `togglePivoted`, `getIsPivotValue`, `togglePivotValue`, `getPivotResult`; column def `enablePivot: false`. Text keys `pivotTotal`, `pivotBlank`, `pivotValueHeader`.
