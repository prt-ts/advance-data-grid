---
"@prt-ts/advance-data-grid": minor
---

Column pinning: pin columns to the start or end through `initialState`, controlled `state.columnPinning` / `onColumnPinningChange`, or `column.pin()`. Pinned areas stay in place while the middle scrolls sideways and only visible middle columns are drawn. The virtualizer lays columns out in display order and adds `scrollToColumn`, which never scrolls a column under a pinned area.
