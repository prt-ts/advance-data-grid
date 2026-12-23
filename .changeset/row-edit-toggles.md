---
"@prt-ts/advance-data-grid": patch
---

Row Editing Mode:

- The editing row stays in view while the Grid scrolls, at the top or bottom edge.
- Clicking a cell with a popup editor in the editing row opens the editor; before, only Tab did.
- Checkboxes, switches and star ratings show their new value when clicked, instead of only after the row is saved.

Clicking a row that is already in view no longer scrolls the Grid to fit its open Detail Row, so a double-click opens the editor.
