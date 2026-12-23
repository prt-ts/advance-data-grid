---
"@prt-ts/advance-data-grid": minor
---

Excel export from the `/excel` entry: `exportToExcel`, `downloadExcel` and `createExcelWorkbook` write .xlsx files with typed values in Excel number formats that match the grid, column widths, frozen headers and start-pinned columns, Column Groups as merged headers, and Group Rows as outline levels. exceljs (optional peer) loads only when an export runs. The export menu is now `DataGridExportMenu` (`DataGridCsvExportMenu` stays as an alias) and offers Excel through its `excel` prop; the ready-made grid takes `excelExport`. Data types can declare `exportAs`, `intlOptions` and `excelFormat`.
