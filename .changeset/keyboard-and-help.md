---
"@prt-ts/advance-data-grid": minor
---

More keyboard shortcuts, and Help for the people who use the Grid.

**These keys change when you upgrade:**

- **Enter on a column header** still sorts at once, and now also goes into the header: Tab moves between its sort, filter and menu buttons, and Escape comes back out. Shift+Enter and Ctrl/Cmd+Enter add to the sort and stay on the header.
- **Delete or Backspace** empties the selected editable cells, as one undo step. `onEditTransaction` gets it with the new source `clear`.
- **Space on a header** only picks the column up. It no longer sorts a column that can't be moved.
- **Shift+Space** selects whole rows, also on a cell that opens its row.
- **A ? button** shows at the bottom of the side panel, and Ctrl/Cmd+/ opens the same Help. `disableHelp` removes both, and `helpTopics` changes what it says.

**New keys:**

- With `enableFillHandle`, Alt+Shift+arrows fill any number of cells in any direction.
- Ctrl/Cmd+D and Ctrl/Cmd+R on one cell copy the cell above it, or to its left.
- Ctrl/Cmd+A selects all cells, and Ctrl/Cmd+Enter saves an edit to all the selected cells.
- Alt+Arrow Down opens the cell menu, for keyboards without a Menu key.
