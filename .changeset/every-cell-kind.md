---
"@prt-ts/advance-data-grid": patch
---

Delete, cut, paste and fill now suit every kind of cell. Delete no longer breaks the page on multi-select and tags cells.

- Delete and cut empty multi-select and tags cells to `[]`, as **Clear selection** does, and untick checkboxes and switches to `false`. Other cells still get `null`.
- Delete and cut leave columns with `editorClearable: false` alone, since those must always have a value.
- Text pasted into multi-select and tags cells is read as a list ("Online, Retail"). Text naming an option the column doesn't have is rejected.
- Fill turns a value into the other column's type, such as the text "42" into the number 42, and skips cells it doesn't fit. It used to write the value as it was.
- Copying between number, currency and percent columns keeps every decimal.
- A Cell Editor of your own whose value is a list can say so with `multiple: true`.
