---
"@prt-ts/advance-data-grid": minor
---

Tab now goes into the Grid and out of it again in one step, and the arrow keys do the moving inside.

**These keys change when you upgrade:**

- **Tab into the Grid** goes to the cell you were on last, or to the first column's header. It used to go to the first cell.
- **Tab and Shift+Tab on a cell** leave the Grid. They used to move along the row. While you edit a cell, Tab still saves and moves on.
- **The side panel's buttons** are one stop for Tab. The arrow keys, Home and End move between them.
- Cells no longer have `tabindex="0"`. If your tests look for it, use the focused cell instead.
