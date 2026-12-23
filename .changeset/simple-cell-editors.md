---
"@prt-ts/advance-data-grid": minor
---

Add currency, percent, checkbox, switch, rating and colour Cell Editors, and a `cellEditors` option to register a Cell Editor by name or replace a built-in one. Checkbox and switch cells toggle with Space or a click without opening an editor (`toggle` on `CellEditor`, `grid.saveCellValue`). Boolean columns are editable with a checkbox; pasted percentages with a % sign and amounts with a currency symbol parse (`parseLocalePercent`, `parseLocaleCurrency`).
