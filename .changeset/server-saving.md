---
"@prt-ts/advance-data-grid": minor
---

Save edits through the Data Source: `dataSource.save` receives Edit Transactions in both Commit Modes, per-cell failures stay in the Draft marked with their error (`cell.getSaveError()`), and saved values update the cached rows without a refresh. `createInMemoryDataSource` gains `getRowId`, `checkSave` and `saveDelay`.
