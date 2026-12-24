const controlRef =
  "#65: Button, Input, Checkbox and menu content drop their ref on React 18"
const rowRef = "#65: DataGridRow drops the consumer's ref on React 18"

/** Tests that can't pass on React 18 yet, as `file > test name`, with the reason. Only remove entries. */
export const notYetPassing: Record<string, string> = {
  "cell-editing.test.tsx > Ctrl/Cmd+F in an open Cell Editor is left to the browser and doesn't open Find":
    controlRef,
  "cell-menu.test.tsx > Shift+F10 and the Menu key open the menu on the Focused Cell; it works from the keyboard and returns focus":
    controlRef,
  "cell-ranges.test.tsx > Find matches stay highlighted inside a selected Cell Range":
    controlRef,
  "cell-ranges.test.tsx > the grand-total row stays out of Cell Ranges, the status bar and Find":
    controlRef,
  "client-paging.test.tsx > find opens the page of the match": controlRef,
  "column-menu.test.tsx > {Shift>}{F10}{/Shift} on a focused header opens its menu, which works from the keyboard and gives focus back":
    controlRef,
  "column-menu.test.tsx > {ContextMenu} on a focused header opens its menu, which works from the keyboard and gives focus back":
    controlRef,
  "column-menu.test.tsx > {Alt>}{ArrowDown}{/Alt} on a focused header opens its menu, which works from the keyboard and gives focus back":
    controlRef,
  "column-menu.test.tsx > with a filter, Alt+ArrowDown opens the filter and Shift+F10 the menu, whose keys stay in it":
    controlRef,
  "condition-filter.test.tsx > filter state can be controlled from outside and the consumer receives each model":
    controlRef,
  "condition-filter.test.tsx > typing in a header's filter neither sorts nor moves the column":
    controlRef,
  "filter-row.test.tsx > the keyboard reaches the Filter Row between the headers and the rows":
    controlRef,
  "filter-row.test.tsx > a Set Filter shows in the Filter Row as how many values it keeps":
    controlRef,
  "find.test.tsx > Ctrl/Cmd+F in the grid opens find instead of the browser's find":
    controlRef,
  "find.test.tsx > matching cells are highlighted, matching the displayed text in any case":
    controlRef,
  "find.test.tsx > Enter and Shift+Enter step through matches, focusing each and announcing its position":
    controlRef,
  "find.test.tsx > Escape closes find, clears the highlights and returns focus to the match":
    controlRef,
  "find.test.tsx > matches in rows and columns that aren't on screen count, and stepping scrolls to them":
    controlRef,
  "find.test.tsx > blocks place the find bar with the find slot; its text is translatable":
    controlRef,
  "keyboard-navigation.test.tsx > the header filter button stays out of the tab order and Alt+ArrowDown opens it":
    controlRef,
  "row-heights.test.tsx > building blocks measure rows and still pass the row element to the consumer's ref":
    rowRef,
  "server-row-model.test.tsx > Find steps to a match below rows that are not loaded":
    controlRef,
  "server-row-model.test.tsx > a Set Filter on a server grid lists the loaded values and sends its model":
    controlRef,
  "server-select-all.test.tsx > the select-all menu opens from the focused header and clears the selection":
    controlRef,
  "side-panel-resize.test.tsx > the advanced filter is an icon button to the right of the search box":
    controlRef,
  "side-panel.test.tsx > the filters panel lists the active filters with their filter UI and clears them":
    controlRef,
}
