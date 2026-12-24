---
"@prt-ts/advance-data-grid": minor
---

The Data Wrangler has a new layout, in both the shadcn and the Fluent UI version:

- A summary panel with the data's shape, quality and column types, and suggestions for problems it finds.
- An analysis of the clicked column: counts, statistics, distribution and most common values.
- Compact column headers. The charts in them are now off until switched on, and the View menu shows and hides each part.
- Search, filters, row numbers and row checkboxes. Selected rows and columns can be removed, or extracted or transposed to a new sheet.
- Several sheets through `sheets`, each with its own steps, and `parseExcel`, `wranglerExcel` and `downloadWranglerExcel` in the `/excel` entry.
- A Raw JSON tab, and JSON and Excel exports.

`onStepsChange` also receives the sheet's id. The texts `summaryOf`, `allData`, `showCode`, `hideCode` and `distinct` are gone.
