---
"@prt-ts/advance-data-grid": minor
---

Save and restore the Grid's layout. `grid.getLayout()` returns column order, widths, visibility, pinning, sort, filters and grouping as plain JSON, and `grid.setLayout(layout)` puts it back. On the ready-made `DataGrid` (or `useDataGrid`), `initialLayout` restores a saved layout when the Grid is created and `onLayoutChange` receives the layout each time it changes, for saving to local storage or a server. Restoring skips columns that no longer exist. Capabilities add their own state to the layout through a `layoutState` entry on their feature.
