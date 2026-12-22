---
"@prt-ts/advance-data-grid": minor
---

Row dragging: set `enableRowDragging` and `onRowMove` to let users reorder rows by a drag handle column, with a drop indicator and auto-scroll, or from the keyboard (focus a handle, space, up/down arrows, space). The grid reports each move as `{ rowId, targetRowId, fromIndex, toIndex }` (data indexes) and the host applies it, e.g. with `applyRowMove(data, move)`. Dragging is off while sorting, grouping or Tree Data is on. `getRowLabel` names rows in handles and announcements. Building blocks: `createRowDragColumn()`, `DataGridRowDragHandle`, `rowDragColumnId`; headless: `rowDraggingFeature`, `grid.getCanDragRows()`, `grid.moveRow(rowId, targetRowId)`, `row.getLabel()`.
