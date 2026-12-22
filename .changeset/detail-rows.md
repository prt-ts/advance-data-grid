---
"@prt-ts/advance-data-grid": minor
---

Detail Rows: set `renderDetailRow={({ row }) => ...}` to let rows expand an area underneath that shows any content, including another Grid. `getRowHasDetail` picks which rows have one, `detailToggleColumnId` picks the column with the expand button (first column by default), and the open rows are the stock `expanded` state. A Detail Row spans the visible width, stays in view while the Grid scrolls sideways, is measured with any row height mode, and counts in `aria-rowcount`/`aria-rowindex`. A Grid inside a Detail Row keeps its state (sorting, sizes and so on) when the row is closed or scrolled away. New block `DataGridDetailRow` and `DataGridBody`'s `detailRow` slot; `estimatedDetailRowHeight` sets the first guess. Headless: `detailRowFeature`, `grid.getHasDetailRows()`, `row.getHasDetailRow()`, `row.getIsDetailRowOpen()`, `cell.getIsDetailToggleCell()`.
