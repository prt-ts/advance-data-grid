---
"@prt-ts/advance-data-grid": patch
---

Undoing a saved row edit now reverts every cell of the row instead of only the last one, and a cancelled row edit leaves nothing to undo. Undo and redo wait while a step touches the row being edited.
