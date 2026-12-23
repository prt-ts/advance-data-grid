---
"@prt-ts/advance-data-grid": minor
---

Row Editing Mode: `editMode="row"` opens editors for every editable cell of a row; saving checks each cell plus an optional `validateRow` and sends one Edit Transaction, cancelling restores the row. Adds `DataGridRowEditActions` and the `active` Cell Editor prop.
