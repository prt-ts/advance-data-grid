---
"@prt-ts/advance-data-grid": minor
---

Saved Views: give the Grid `getViews` and `setViews`, and users can save the layout under a name, switch between views, reorder, rename and delete them, and choose the one to open with, in a new Views panel. Views load at the same time as the rows, and the Grid shows its original layout as a skeleton meanwhile. If they fail, or take longer than `viewsTimeout` (5 seconds unless you set it), the Grid opens with its original layout.
