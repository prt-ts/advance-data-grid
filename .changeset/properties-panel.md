---
"@prt-ts/advance-data-grid": minor
---

New **Properties** panel: add `"properties"` to the side panel's `panels` and users can change the Grid themselves. It has density, text size, stripes, borders, text wrapping, filter row, status bar, totals, pages, frozen columns, edit mode and more, plus buttons to expand or collapse all, fit the columns and reset the Grid. Settings are saved in the layout and in Saved Views (not rows per page or open levels), and Grids in Detail Rows follow what the user changes in the look. `propertyItems` removes, reorders or adds settings.

New props that go with it: `rowNumbers`, `highlightRow`, `fontSize`, and `wrapText` for every column.
