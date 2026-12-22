---
"@prt-ts/advance-data-grid": minor
---

CSV export: `exportToCsv(grid, options)` and `downloadCsv(grid, options)` export all, visible or selected rows, as displayed or raw values, with hidden columns and Column Group header rows following the options. `DataGridCsvExportMenu` and the ready-made grid's `csvExport` prop offer it in the UI. The row and column rules (`getExportTable`, `getExportValue`) are shared for Excel export.
