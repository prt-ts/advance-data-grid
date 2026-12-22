---
"@prt-ts/advance-data-grid": minor
---

Row Grouping and the Group Panel. Set `groupPanel` on `DataGrid` (or pass `toolbar={<DataGridGroupPanel />}` to `DataGridRoot`) and drag headers into it, with the pointer or from the keyboard, to group rows; drag chips to reorder groups and remove them with their button. Group Rows show the group value and its row count, expand and collapse one at a time or all together, and expose their level and expanded state (the grid becomes a `treegrid`). Grouping is the stock `grouping` state (`state.grouping`, `onGroupingChange`, `initialState.grouping`, `column.toggleGrouping()`), plus `grid.groupByColumn(columnId, index?)`, `grid.getIsRowGrouping()` and `row.getGroupChildCount()` from the new `rowGroupingFeature`.
