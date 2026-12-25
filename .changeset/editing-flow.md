---
"@prt-ts/advance-data-grid": minor
---

Editing from the keyboard, in the shadcn and Fluent Grids.

**Changed defaults**

- Enter now goes to the next cell of the row, and on to the next row at its end. Set `enterDirection="column"` to go down as before.
- A popup Cell Editor keeps the keyboard until it closes: Tab stays inside, and Enter or Escape goes back to the cell. The next Enter moves on.
- With `editMode="row"`, Enter goes through the row's cells instead of saving. On the last cell it saves and edits the next row. Ctrl+Enter saves from any cell, and a click outside the row saves it. Put `data-keep-row-editing` on elements of your own that must not.
- While a popup editor is open, its cell shows the value on one line, and a row with `rowHeight="auto"` keeps its height instead of growing.
- Select, multi-select and async picker editors end with "Clear selection". Set `editorClearable: false` on a column to leave it out.

- While a row is edited, only the cell you are in has the strong border. The row's other editors have a thin gray one.

**Fixed**

- In a row being edited, the editor no longer takes focus back when you move to a control outside the Grid.

**Added**

- `editorIcon` on a column, `icon` on a Cell Editor and `editorIcons="always"` on the Grid set the icons of dropdowns, calendars and other popup editors.
- `editActions={false}` hides the Grid's Save, Cancel and Discard buttons, and `gridRef` gives your own buttons `saveRowEdit()`, `cancelRowEdit()`, `saveDraft()` and `discardDraft()`.
- `editNextRow()` on the Grid.
