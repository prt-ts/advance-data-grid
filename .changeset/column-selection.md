---
"@prt-ts/advance-data-grid": minor
---

Whole columns can be selected as a Cell Range: with Ctrl+Space, or "Select column" in the column menu. Set `enableColumnSelection` to also select by clicking a header, or a column group's header for all its columns (Shift extends, Ctrl/Cmd adds or removes); sorting then moves to a button in the header. Selecting a selected column again unselects it. In code, use `column.select()` and `column.unselect()`. Ctrl+Space on a header used to add the column to the sort; Ctrl+Enter still does.
