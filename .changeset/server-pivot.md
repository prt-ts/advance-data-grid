---
"@prt-ts/advance-data-grid": minor
---

Pivot on the server: with a Data Source, requests carry `pivot` (pivot and value columns) and the value Aggregations, the Grid builds its pivot columns from the `pivotResultColumns` the Data Source returns, and changing pivot settings clears the cache. `createInMemoryDataSource` pivots too.
