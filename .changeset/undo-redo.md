---
"@prt-ts/advance-data-grid": minor
---

Undo and redo. Ctrl/Cmd+Z undoes the last Edit Transaction and Ctrl/Cmd+Shift+Z or Ctrl+Y redoes it, a whole transaction at a time (one paste or fill is one step); the Focused Cell moves to the first changed cell. Undo and redo send their own Edit Transactions with source `"undo"` / `"redo"` through `onEditTransaction`. Call `grid.undo()`, `grid.redo()`, `grid.getCanUndo()`, `grid.getCanRedo()` and `grid.clearEditHistory()` from code; `editHistoryDepth` (default 100, 0 turns it off) sets how far back undo goes, and a new edit clears the redo history. The history is the `editHistory` state slice (`state.editHistory` / `onEditHistoryChange`).
