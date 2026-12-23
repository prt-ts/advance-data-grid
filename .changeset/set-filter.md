---
"@prt-ts/advance-data-grid": minor
---

Add the Set Filter: `filter: "set"` on a column (the default for `select` columns) opens a list of the column's distinct values with row counts, search, select-all for the matches and a (Blanks) entry. Long lists draw only the visible entries. The filter model is `{ kind: "set", values }`; headless `column.getSetFilterEntries()` and `DataGridSetFilter` are exported, and stock column faceting is now registered.
