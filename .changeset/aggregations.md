---
"@prt-ts/advance-data-grid": minor
---

Aggregations. Group Rows show each value column's Aggregation (TanStack's row aggregation): sum by default for number columns, or set `aggregationFn` to `"mean"` (Average), `"count"`, `"min"`, `"max"`, `"first"`, `"last"` and the other built-ins. Results are formatted with the column's data type (count as a plain number). `grandTotalRow: "top" | "bottom"` adds a grand-total row pinned under the header or to the bottom (`DataGridGrandTotalRow` / `DataGridGrandTotalCell` blocks, `DataGridBody grandTotalRow` slot). Users change a column's Aggregation from the column menu's Aggregation submenu (state `columnAggregation`, `onColumnAggregationChange`; column def `aggregationOptions`, data type `aggregations` choose what is offered). Register custom Aggregations, with an optional `merge` of subgroup results, a `label` and a result `dataType`, through the `aggregationFns` option and use them by name.
