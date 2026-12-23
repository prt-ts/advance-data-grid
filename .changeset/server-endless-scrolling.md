---
"@prt-ts/advance-data-grid": minor
---

Add the Server Row Model with endless scrolling: pass a `dataSource` and the Grid loads blocks of rows (`serverBlockSize`, default 100) as the user scrolls, sending the current sort, filters and Quick Search. Rows not loaded yet show the Loading Skeleton, sort or filter changes clear the cache and ignore earlier responses, and failed blocks show an error with a retry. `createInMemoryDataSource` is exported for tests and demos.
