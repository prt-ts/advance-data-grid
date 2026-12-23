---
"@prt-ts/advance-data-grid": minor
---

Server paging: `serverPaging` turns a Server Row Model into page-number mode. The Data Source gets one page at a time (`pageIndex`, `pageSize` on the request), paging state is the stock `pagination` slice (`state.pagination`, `onPaginationChange`, `initialState`), and a new sort, filter or Quick Search goes back to the first page. The ready-made grid shows `DataGridPagination` page controls (`pageSizeOptions` sets the rows-per-page choices).
