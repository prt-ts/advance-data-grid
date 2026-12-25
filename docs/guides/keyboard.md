# Keyboard shortcuts

On a Mac, use Cmd where this page says Ctrl, except for Ctrl+Space.

## Move

| Keys                | Action                                      |
| ------------------- | ------------------------------------------- |
| Arrow keys          | Move one cell                               |
| Ctrl+Arrow          | Jump to the edge of the data                |
| Home, End           | First or last cell of the row               |
| Ctrl+Home, Ctrl+End | First or last cell of the Grid              |
| Page Up, Page Down  | Move one screen                             |
| Tab, Shift+Tab      | Next or previous cell, then out of the Grid |

## Select

| Keys                                      | Action                            |
| ----------------------------------------- | --------------------------------- |
| Shift with any key that moves, except Tab | Extend the Cell Range             |
| Ctrl+Space                                | Select the column, or unselect it |
| Space on a checkbox cell                  | Tick the row                      |

## Edit

| Keys                   | Action                                     |
| ---------------------- | ------------------------------------------ |
| Enter or F2            | Edit the cell                              |
| Any character          | Replace the value                          |
| Enter, Shift+Enter     | Save, then go to the next or previous cell |
| Tab, Shift+Tab         | Save, then move right or left              |
| Escape                 | Cancel                                     |
| Space                  | Switch a checkbox or switch                |
| Ctrl+Z                 | Undo                                       |
| Ctrl+Shift+Z or Ctrl+Y | Redo                                       |

At the end of a row, Enter goes on in the next row. Set `enterDirection="column"` to make Enter go down and Shift+Enter go up instead. On a cell that can't be edited, Enter moves the same way.

### In a popup

Dropdowns, calendars and long text open in a popup that keeps the keyboard until it closes.

| Keys           | Action                                                 |
| -------------- | ------------------------------------------------------ |
| Tab, Shift+Tab | Next or previous control in the popup, round and round |
| Enter          | Save, close, and go back to the cell                   |
| Escape         | Cancel, close, and go back to the cell                 |

Back on the cell, Enter goes on to the next one. Press F2 or type to open the popup again.

### When editing a whole row

These apply with `editMode="row"`.

| Keys               | Action                                                            |
| ------------------ | ----------------------------------------------------------------- |
| Enter, Shift+Enter | Next or previous cell of the row, whatever `enterDirection` is    |
| Enter, last cell   | Save the row, then edit the next one from its first editable cell |
| Ctrl+Enter         | Save the row from any cell                                        |
| Escape             | Cancel the row; with a popup open, close only the popup           |

## Copy and fill

| Keys                   | Action                                      |
| ---------------------- | ------------------------------------------- |
| Ctrl+C, Ctrl+X, Ctrl+V | Copy, cut, paste                            |
| Escape                 | Cancel a cut                                |
| Ctrl+D, Ctrl+R         | Fill down or right, with `enableFillHandle` |

## Rows, menus and find

| Keys                                            | Action                       |
| ----------------------------------------------- | ---------------------------- |
| Space, or Right and Left, on an expandable cell | Open or close the row        |
| Space on a drag handle cell                     | Pick the row up, or drop it  |
| Shift+F10 or the Menu key                       | Open the cell or column menu |
| Ctrl+F                                          | Find                         |
| Enter, Shift+Enter in the find box              | Next or previous match       |
