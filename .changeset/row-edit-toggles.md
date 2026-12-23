---
"@prt-ts/advance-data-grid": patch
---

The row being edited, or holding the cell being edited, stays in view at the top or bottom edge while the Grid scrolls.

Row Editing Mode:

- Clicking a cell with a popup editor in the editing row opens the editor; before, only Tab did.
- Checkboxes, switches and star ratings show their new value when clicked, instead of only after the row is saved.

Clicking a row that is already in view no longer scrolls the Grid to fit its open Detail Row, so a double-click opens the editor.

Scrolling sideways past the cell being edited no longer closes its editor and loses the typed text.
