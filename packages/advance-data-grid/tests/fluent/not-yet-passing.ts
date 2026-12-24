/** Shared tests the Fluent Grid can't pass yet, by the ticket or stage of #63 that will fix them. "*" is every test in the file. */
export const notYetPassing: Record<string, Record<string, string[]>> = {
  "Stage 3: Editing": {
    "cell-editing.test.tsx": ["*"],
    "cell-editors.test.tsx": ["*"],
    "cell-ranges.test.tsx": [
      "Shift+arrows extend a range on editable cells, while Shift+Space and Ctrl/Cmd keys never start an edit",
      "clicking inside an open Cell Editor keeps it open and focused",
    ],
    "choice-editors.test.tsx": ["*"],
    "client-paging.test.tsx": [
      "the row being edited stays in view on other pages, and saves there",
    ],
    "clipboard.test.tsx": [
      "pasting from a spreadsheet converts each column's type and reports cells that fail",
      "a single value fills the selected Cell Range; a bigger paste stops at the edge of the Grid",
      "cut clears the source cells when the paste happens, and one undo reverts it",
      "a date pasted as the Grid shows it, with the month's name, is read as a date",
      "paste leaves the cells hidden under a merged cell alone",
    ],
    "draft-saving.test.tsx": ["*"],
    "fill-handle.test.tsx": [
      "the Fill Handle sits on the end corner of the last Cell Range and only when enabled",
      "dragging down continues a number series and copies text, as one undoable fill",
      "dates continue by month or by day when the source has a steady step",
      "dragging up, left and right fills in that direction; one value repeats",
      "Escape cancels a Fill Handle drag",
      "text ending in a steady number continues as a series",
      "Ctrl+D copies the top row of the Cell Range down it and Ctrl+R the first column across",
      "Ctrl+R copies the first column of the Cell Range across it",
      "dragging the Fill Handle past the grid's edge scrolls it and keeps filling",
      "a fill dragged past the bottom edge follows the last row above pinned rows",
    ],
    "popup-editors.test.tsx": [
      "popup Cell Editors keep focus inside and save, cancel and move like inline ones",
      "the date Cell Editor types and shows dates in the user's locale and picks them from a calendar",
      "date and date-time Cell Editors follow the Grid's locale",
      "the time Cell Editor types times in the user's locale or picks one from a list",
      "the time Cell Editor follows the Grid's locale",
    ],
    "row-editing.test.tsx": [
      "editing a row opens every editable cell and saves them as one Edit Transaction",
      "Escape restores the whole row",
      "an invalid cell or a failing row rule blocks saving the row",
      "in batch Commit Mode a saved row waits in the Draft as one Edit Transaction",
      "a row of popup, choice, simple and toggle editors opens without a render loop",
      "Tab in Row Editing Mode scrolls a column that was out of view in and edits it",
      "a checkbox in the editing row shows each click, and Escape restores it",
      "a star rating in the editing row shows the clicked value",
      "a press on a popup editor's cell in the editing row opens it, and a second press keeps typing",
      "the editing row stays in view while the Grid scrolls (open Detail Row: false)",
      "the editing row stays in view while the Grid scrolls (open Detail Row: true)",
      "the cell being edited stays in view while the Grid scrolls (customer)",
      "scrolling sideways keeps the open Cell Editor and its text (cell mode)",
      "scrolling sideways keeps the open Cell Editor and its text (row mode)",
      "undo reverts a saved row edit as one step",
      "in batch Commit Mode undo reverts a saved row edit as one step",
      "a cancelled row edit leaves nothing to undo",
    ],
    "server-row-model.test.tsx": [
      "editing a row that isn't loaded does nothing, and an edit survives its row being dropped from the cache",
    ],
    "server-saving.test.tsx": [
      "immediate Commit Mode saves each Edit Transaction through the Data Source and updates the cached row",
      "batch Commit Mode sends the collected Edit Transactions on Save",
      "per-cell failures mark those cells and keep their Draft values for the next Save",
      "a rejected save marks every cell in it and keeps the values",
      "invalid cells stay in the Draft and never reach the Data Source",
      "editing a grouped Server Row Model saves the leaf row and shows the new value",
      "Draft and saved values show in nested accessorKey and accessorFn columns",
    ],
    "undo-redo.test.tsx": [
      "Ctrl+Z undoes the last Edit Transaction and Ctrl+Shift+Z or Ctrl+Y redoes it",
      "history depth limits how far undo goes, and a new edit clears the redo history",
      "a depth of 0 turns undo off",
      "Cmd+Z in an open Cell Editor is left to the input; on the cell it undoes",
      "the undoRedo buttons step through edits and are disabled when there is nothing to step",
    ],
    "validation.test.tsx": ["*"],
    "cell-menu.test.tsx": [
      "Shift+F10 and the Menu key open the menu on the Focused Cell; it works from the keyboard and returns focus",
    ],
  },
  "Stage 4: Filters and panels": {
    "client-paging.test.tsx": [
      "ticked rows stay ticked on other pages, and select all ticks every page",
      "Shift-click on the tick box of another page ticks the rows between",
    ],
  },
  "Stage 5: Structure and server": {
    "cell-ranges.test.tsx": [
      "the grand-total row stays out of Cell Ranges, the status bar and Find",
    ],
    "control-columns.test.tsx": [
      "dragging over drag handles and tick boxes selects no cells",
    ],
    "pivot-panel.test.tsx": ["*"],
    "server-row-grouping.test.tsx": [
      "server paging pages through top-level Group Rows; an open group shows all its children",
    ],
    "grid-frame.test.tsx": [
      "the toolbar, grid, side panel and status bar share one frame of the size asked for",
    ],
  },
  "Stage 6: Remaining parts": {
    "csv-export.test.tsx": [
      "the ready-made grid's export menu downloads the selected rows",
      "the export menu block works beside a hand-built grid with raw values",
      "the export menu's text comes from the text table",
    ],
    "data-wrangler.test.tsx": ["*"],
    "excel-export.test.tsx": [
      "the ready-made grid's export menu downloads an Excel file",
      "the export menu block offers CSV and Excel beside a hand-built grid",
    ],
    "formulas-in-grid.test.tsx": [
      "typing a formula shows its result and stores references by column id and row id",
      "editing a formula cell shows the formula, and dependent cells recalculate after an Edit Transaction",
      "ranges become the rows they covered, and formulas can use other formulas",
      "columns without enableFormulas keep text starting with = as text",
      "references follow rows by row id through sorting",
      "references follow rows by row id through filtering",
      "formula errors are shown on the cell with a message from the text table",
      "custom functions registered with createGridFormulas can be used",
      "pasting a formula stores references by column id and row id",
      "Row Editing Mode stores a typed formula's references by id",
    ],
    "refs.test.tsx": [
      "a ref on each building block gets its element, and null when it unmounts",
      "a ref works on the parts that only show in some states",
    ],
    "sparkline.test.tsx": ["*"],
    "text-and-direction.test.tsx": [
      "sparkline summaries come from the text table",
    ],
  },
}
