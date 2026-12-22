---
"@prt-ts/advance-data-grid": minor
---

Sorting: click a header to sort ascending, descending, then not at all; Shift-click adds columns. Headers show direction and sort order and expose them through `aria-sort` and an accessible description. Sort state can be controlled with `state.sorting` and `onSortingChange`, and turned off with `enableSorting` per column or for the whole Grid. `SortingState`, `ColumnSort`, `Updater` and `functionalUpdate` are re-exported.
