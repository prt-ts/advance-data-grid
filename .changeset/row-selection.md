---
"@prt-ts/advance-data-grid": minor
---

Row selection: `enableRowSelection` adds a checkbox column to the ready-made grid (or add `createRowSelectionColumn()` yourself). Shift-click selects a range, and the header checkbox selects all rows or all rows matching the filter (`rowSelectAllScope`). Selection is keyed by row id, so it survives sorting and filtering, can be controlled through `state.rowSelection` / `state.rowSelectAll`, and is announced with `aria-selected` and `aria-multiselectable`. `grid.getRowSelectionModel()` describes the selection as row ids or as a scope minus excluded ids. Column filtering and sorting row models are now registered.
