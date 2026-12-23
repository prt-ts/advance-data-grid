---
"@prt-ts/advance-data-grid": minor
---

Cell Ranges and a status bar. Drag across cells, Shift-click or press Shift+arrows (also with Ctrl/Cmd, Home/End and Page Up/Down) to select a Cell Range from the Focused Cell; Ctrl/Cmd-click or drag adds more ranges. Dragging past the edge scrolls the Grid, and ranges are drawn as one block across pinned columns and pinned rows (selection now follows the drawn row order when rows are pinned). Selected cells get `aria-selected`. The state is stock `cellSelection` (`state.cellSelection` / `onCellSelectionChange`). New: `DataGridStatusBar` block and `DataGrid statusBar` prop (count, sum, average, min and max; figures from one column use its format), `grid.getCellRangeSummary()`, `grid.getHasCellRange()`, `grid.extendCellRange(move)`, `grid.getCellRangeMoveForKey(event)`, `grid.getIsSelectingCellRange()`, text keys `statusBar*`, and the `CellSelectionState`, `CellSelectionRange`, `CellSelectionBounds` and `CellRangeSummary` types.
