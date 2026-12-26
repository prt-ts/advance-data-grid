---
"@prt-ts/advance-data-grid": minor
---

`getExcelSheet(grid, options)` returns the Grid as plain worksheet data: values, number formats, column widths, merged headers, frozen panes and outline levels. Pass it to any library that writes .xlsx files, so `exceljs` is no longer needed for the Excel export. `downloadExcel` still works as before, with `exceljs`.
