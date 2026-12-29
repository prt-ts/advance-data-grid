# Keyboard shortcuts

On a Mac, use Cmd where this page says Ctrl, except for Ctrl+Space, and Option for Alt. The Mac's Delete key works like Delete here. Users find these keys in [Help](help.md), drawn for their own keyboard.

## Into and out of the Grid

The Grid is one stop for Tab, however many cells it has. The arrow keys move inside it.

| Keys           | From               | Action                                                           |
| -------------- | ------------------ | ---------------------------------------------------------------- |
| Tab, Shift+Tab | Outside the Grid   | Go to the cell you were on last, or to the first column's header |
| Tab            | A cell or a header | Go on to what comes after the Grid                               |
| Shift+Tab      | A cell or a header | Go back to what comes before the Grid                            |

Links and buttons you draw in your own cells are stops of their own, after the cell. Give them `tabIndex={-1}` to leave them out.

The side panel's buttons are one stop too: the arrow keys, Home and End move between them, and Tab goes on. Enter or Space opens a panel and goes into it. Tab then stays inside until Escape closes the panel and comes back to its button.

## Move

| Keys                | Action                         |
| ------------------- | ------------------------------ |
| Arrow keys          | Move one cell                  |
| Ctrl+Arrow          | Jump to the edge of the data   |
| Home, End           | First or last cell of the row  |
| Ctrl+Home, Ctrl+End | First or last cell of the Grid |
| Page Up, Page Down  | Move one screen                |

## Column headers

Arrow Up from the first row goes to the headers, and the arrow keys move between them.

| Keys                    | Action                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| Enter                   | Sort, and go into the header, to its first button. Enter again on the sort button reverses the sort |
| Tab, Shift+Tab          | Inside a header: next or previous button (sort, filter, ⋮), round and round                         |
| Escape                  | Come back out to the header                                                                         |
| Shift+Enter, Ctrl+Enter | Add the column to the sort, without going in                                                        |
| Alt+Arrow Down          | Open the filter, or the column menu when there is no filter                                         |
| Alt+Left, Alt+Right     | Make the column narrower or wider                                                                   |
| Space                   | Pick the column up, or drop it. Arrow keys move it, Escape cancels                                  |
| Enter on a Column Group | Collapse or expand it                                                                               |

## Select

| Keys                          | Action                            |
| ----------------------------- | --------------------------------- |
| Shift with any key that moves | Extend the Cell Range             |
| Ctrl+Space                    | Select the column, or unselect it |
| Shift+Space                   | Select whole rows                 |
| Ctrl+A                        | Select all cells                  |
| Space on a checkbox cell      | Tick the row                      |

## Edit

| Keys                   | Action                                            |
| ---------------------- | ------------------------------------------------- |
| Enter or F2            | Edit the cell                                     |
| Any character          | Replace the value                                 |
| Enter, Shift+Enter     | Save, then go to the next or previous cell        |
| Tab, Shift+Tab         | Save, then move right or left                     |
| Ctrl+Enter             | Save to every selected cell of the same data type |
| Escape                 | Cancel                                            |
| Delete or Backspace    | Empty the selected cells                          |
| Space                  | Switch a checkbox or switch                       |
| Ctrl+Z                 | Undo                                              |
| Ctrl+Shift+Z or Ctrl+Y | Redo                                              |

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

| Keys                   | Action                                          |
| ---------------------- | ----------------------------------------------- |
| Ctrl+C, Ctrl+X, Ctrl+V | Copy, cut, paste                                |
| Escape                 | Cancel a cut                                    |
| Alt+Shift+Arrow        | Fill in that direction, with `enableFillHandle` |
| Ctrl+D, Ctrl+R         | Fill down or right, with `enableFillHandle`     |

Hold Alt+Shift and press an arrow key once for each cell to fill. The cells are marked first and filled when you let go; Escape cancels. The values are copied or continued as a series, just as with the Fill Handle.

Ctrl+D copies the first selected row down over the rest, and Ctrl+R the first selected column to the right. With one cell selected, they copy the cell above it, or to its left.

## When rows open something

With `navigationMode="row"` the keys work on the whole row. See [Open a row on click](rows.md#open-a-row-on-click).

| Keys                                     | Action                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| Arrow Up, Arrow Down, Page Up, Page Down | Go to another row                                                                         |
| Enter                                    | Open the row's item, or open and close a Group Row. With nothing to open, go into the row |
| Ctrl+Enter                               | The same, and your app can open a new tab                                                 |
| Space                                    | Tick the row, or open and close it when rows can't be ticked                              |
| Right                                    | Open a row that expands, else go into the row, to its cells                               |
| Left                                     | Close an open row                                                                         |
| Alt+Right                                | Go into the row, also when it expands                                                     |
| Ctrl+C                                   | Copy the row                                                                              |

Inside a row, one of its cells has the outline, and the keys stay in the row:

| Keys                   | Action                                                    |
| ---------------------- | --------------------------------------------------------- |
| Left, Right, Home, End | Move between the cells of the row                         |
| Enter                  | Press the cell's button or link, else open the row's item |
| Escape                 | Go back to the whole row                                  |

Tab still leaves the Grid, and a click goes back to whole rows. The keys that edit, fill and select cells do nothing here.

## Rows, menus and find

| Keys                                            | Action                                                  |
| ----------------------------------------------- | ------------------------------------------------------- |
| Space, or Right and Left, on an expandable cell | Open or close the row                                   |
| Right on an open row with details               | Go into its Detail Row                                  |
| Tab, Shift+Tab in a Detail Row                  | Next or previous control, round and round               |
| Escape in a Detail Row                          | Back to its row                                         |
| Alt+Right, Alt+Left on an expandable cell       | Go to the next or previous cell; the row stays as it is |
| Space on a drag handle cell                     | Pick the row up, or drop it                             |
| Shift+F10 or the Menu key                       | Open the cell or column menu                            |
| Alt+Arrow Down on a cell                        | Open the cell menu                                      |
| Ctrl+F                                          | Find                                                    |
| Enter, Shift+Enter in the find box              | Next or previous match                                  |
| Ctrl+/                                          | Open [Help](help.md), or go to it in the side panel     |
