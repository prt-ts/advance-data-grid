---
"@prt-ts/advance-data-grid": minor
---

Server Set Filter values. With a Server Row Model, a Data Source can implement `getSetFilterValues({ columnId, columnFilters, quickSearch, signal })` so Set Filter lists cover all rows, not just the loaded ones. The request carries the other columns' filters (the column's own is left out); the answer is a list of values, alone or as `{ value, label?, count? }`, shown in the order given and formatted with the column's data type when no label is given. The Set Filter shows "Loading values" while it waits and an error with Retry if the request fails (`column.getSetFilterValuesState()`, `column.retrySetFilterValues()`, `grid.subscribeSetFilterValues`). `createInMemoryDataSource` answers these requests and now applies Set Filter models to rows (`setFilterValuesDelay` option). `SetFilterEntry.count` is now optional.
