import type {
  DataGridHelpSection,
  DataGridHelpShortcut,
  DataGridHelpTopic,
} from "@/headless/help-feature"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { canWriteCell } from "@/headless/range-cells"
import { isRowNavigation } from "@/headless/row-navigation-feature"

type Maybe<T> = T | false | undefined

const only = <T>(items: Maybe<T>[]) =>
  items.filter((item): item is T => Boolean(item))

const press = (label: string, ...keys: string[]): DataGridHelpShortcut => ({
  keys,
  label,
})

type WritableCell = Parameters<typeof canWriteCell>[0]
type AnyLeafColumn = ReturnType<AnyDataGrid["getVisibleLeafColumns"]>[number]

// a function decides for each cell, so ask the loaded rows; without any, it may allow some later
function hasEditableCells(grid: AnyDataGrid, columns: AnyLeafColumn[]) {
  const editableOf = ({ columnDef }: AnyLeafColumn) =>
    (columnDef as { editable?: unknown }).editable
  if (columns.some((column) => editableOf(column) === true)) return true
  const asked = columns.filter(
    (column) => typeof editableOf(column) === "function"
  )
  if (!asked.length) return false
  const rows = grid.getRowsInDisplayOrder().filter(Boolean)
  return (
    !rows.length ||
    rows.some((row) => {
      const cells = row.getAllCellsByColumnId()
      return asked.some(({ id }) => {
        const cell = cells[id]
        return !!cell && canWriteCell(cell as unknown as WritableCell)
      })
    })
  )
}

/** What the Grid's user can do, so Help leaves out the rest. */
export function getHelpAbilities(grid: AnyDataGrid) {
  const { options } = grid
  const columns = grid.getVisibleLeafColumns()
  const some = (can: (column: (typeof columns)[number]) => boolean) =>
    columns.some(can)
  const byRow = isRowNavigation(grid)
  const edit = !byRow && hasEditableCells(grid, columns)
  const multiSort = options.multiSortModifier ?? "either"
  const select = options.enableCellSelection !== false
  return {
    byRow,
    openRows: byRow && options.onRowActivate !== undefined,
    groups: grid.getIsRowGrouping(),
    sort: some((column) => column.getCanSort()),
    multiSort:
      multiSort !== "none" &&
      some((column) => column.getCanSort() && column.getCanMultiSort()) &&
      (multiSort === "ctrl" ? ("ctrl" as const) : ("shift" as const)),
    filter: some((column) => column.getHasFilterUI()),
    filterRow: options.enableFilterRow === true,
    find: grid.getCanFind(),
    resize: some((column) => column.getCanResize()),
    reorder: some((column) => column.getCanReorder()),
    columnMenu: some((column) => column.getColumnMenuTrigger() !== "none"),
    menuButton: some((column) =>
      ["both", "button"].includes(column.getColumnMenuTrigger())
    ),
    columnGroups: some((column) => column.parent !== undefined),
    cellMenu: options.enableCellMenu !== false,
    dragRows: grid.getCanDragRows(),
    details: grid.getHasDetailRows(),
    tickRows: !!options.enableRowSelection,
    expand:
      grid.getIsTreeData() ||
      grid.getIsRowGrouping() ||
      !!options.renderDetailRow,
    group: some((column) => column.getCanGroup()),
    pages: grid.getIsServerPaging() || grid.getIsClientPaging(),
    ranges: select && options.enableCellRangeSelection !== false,
    selectColumns: some((column) => column.getCanSelect()),
    clickSelects:
      options.enableColumnSelection === true &&
      some((column) => column.getCanSelect()),
    edit,
    undo: edit && (options.editHistoryDepth ?? 100) > 0,
    rowEdit: edit && options.editMode === "row",
    draft: edit && options.commitMode === "batch",
    fill: edit && select && options.enableFillHandle === true,
    formulas: edit && !!options.formulas,
    views: !!(options.getViews || options.setViews),
    csv: !grid.getIsServerRowModel(),
    enterDown: options.enterDirection === "column",
  }
}

type Abilities = ReturnType<typeof getHelpAbilities>

const section = (
  id: string,
  title: string,
  tips: Maybe<string>[],
  shortcuts: Maybe<DataGridHelpShortcut>[] = []
): Maybe<DataGridHelpSection> => {
  const shown = { tips: only(tips), shortcuts: only(shortcuts) }
  return (
    (shown.tips.length > 0 || shown.shortcuts.length > 0) && {
      id,
      title,
      ...shown,
    }
  )
}

function shortcuts(can: Abilities) {
  return {
    move: [
      ...(can.byRow
        ? [
            press("Go to the row above or below", "ArrowUp", "ArrowDown"),
            press(
              "Go into the row, and move between its cells",
              can.expand ? "Alt+ArrowRight" : "ArrowRight"
            ),
            press("Go back from the cells to the row", "Escape"),
          ]
        : [press("Move one cell", "Arrows")]),
      press("Jump to the edge of the data", "Mod+Arrows"),
      press("First or last cell of the row", "Home", "End"),
      press("First or last cell of the grid", "Mod+Home", "Mod+End"),
      press("Move one screen", "PageUp", "PageDown"),
      press(
        can.byRow
          ? "Leave the grid, or come back to the same row"
          : "Leave the grid, or come back to the same cell",
        "Tab",
        "Shift+Tab"
      ),
    ],
    header: [
      press("Go from the first row to the header", "ArrowUp"),
      press(
        can.sort
          ? "Sort, and go into the header to use its buttons"
          : "Go into the header to use its buttons",
        "Enter"
      ),
      press("Next or previous button in the header", "Tab", "Shift+Tab"),
      press("Come back out of the header", "Escape"),
      can.multiSort &&
        press(
          "Add the column to the sort",
          can.multiSort === "ctrl" ? "Mod+Enter" : "Shift+Enter"
        ),
      can.filter && press("Open the filter", "Alt+ArrowDown"),
      can.columnMenu && press("Open the column menu", "Shift+F10"),
      can.reorder &&
        press("Pick the column up, or drop it where it is now", "Space"),
      can.reorder &&
        press("Move the picked-up column", "ArrowLeft", "ArrowRight"),
      can.resize &&
        press(
          "Make the column narrower or wider",
          "Alt+ArrowLeft",
          "Alt+ArrowRight"
        ),
    ],
    select: [
      can.ranges && press("Select more cells", "Shift+Arrows"),
      can.selectColumns && press("Select the column", "Ctrl+Space"),
      can.selectColumns && press("Select the row", "Shift+Space"),
      can.selectColumns && press("Select all cells", "Mod+A"),
      can.tickRows &&
        press(
          can.byRow ? "Tick the row" : "Tick the row, on its checkbox",
          "Space"
        ),
    ],
    copy: [
      press(can.byRow ? "Copy the row" : "Copy", "Mod+C"),
      can.edit && press("Cut", "Mod+X"),
      can.edit && press("Paste", "Mod+V"),
      can.edit && press("Cancel a cut", "Escape"),
    ],
    fill: [
      can.fill &&
        press("Fill in that direction; let go to finish", "Alt+Shift+Arrows"),
      can.fill && press("Copy the top cell down, or the cell above", "Mod+D"),
      can.fill &&
        press("Copy the first cell right, or the cell to the left", "Mod+R"),
    ],
    edit: can.edit
      ? [
          press("Edit the cell", "Enter", "F2"),
          press("Empty the selected cells", "Delete"),
          press("Save and move right or left", "Tab", "Shift+Tab"),
          can.rowEdit
            ? press("Save the row", "Mod+Enter")
            : press(
                can.enterDown
                  ? "Save and move down or up"
                  : "Save and go to the next or previous cell",
                "Enter",
                "Shift+Enter"
              ),
          !can.rowEdit &&
            can.ranges &&
            press("Save to all the selected cells", "Mod+Enter"),
          press("Cancel the edit", "Escape"),
          can.undo && press("Undo", "Mod+Z"),
          can.undo && press("Redo", "Mod+Shift+Z", "Mod+Y"),
        ]
      : [],
    rows: [
      can.openRows && press("Open the item in the row", "Enter"),
      can.byRow && can.groups && press("Open or close a group", "Enter"),
      can.expand &&
        !(can.byRow && can.tickRows) &&
        press("Open or close the row", "Space"),
      can.expand &&
        press("Open the row, or close it", "ArrowRight", "ArrowLeft"),
      can.details &&
        press("Leave the details of an open row, back to the row", "Escape"),
      can.expand &&
        !can.byRow &&
        press(
          "Go to the next cell without opening or closing the row",
          "Alt+ArrowRight",
          "Alt+ArrowLeft"
        ),
      can.dragRows &&
        press("Pick the row up, or drop it, on its drag handle", "Space"),
      can.dragRows && press("Move the picked-up row", "ArrowUp", "ArrowDown"),
    ],
    other: [
      can.cellMenu && press("Open the cell menu", "Alt+ArrowDown", "Shift+F10"),
      can.find && press("Find", "Mod+F"),
      press("Open this help", "Mod+/"),
    ],
  }
}

/** Help for the people who use the Grid, in the words they see on the page. */
export function getBuiltInHelpTopics(grid: AnyDataGrid): DataGridHelpTopic[] {
  const can = getHelpAbilities(grid)
  const keys = shortcuts(can)
  const topic = (
    id: string,
    title: string,
    sections: Maybe<DataGridHelpSection>[]
  ): DataGridHelpTopic => ({ id, title, sections: only(sections) })

  return [
    topic("basics", "Basic guide", [
      section("cells", "Find your way around", [
        can.openRows &&
          "Click a row to open its item. Or go to the row with the arrow keys and press Enter.",
        can.byRow
          ? "The row with the outline is the one your keys act on."
          : "Click a cell, or press the arrow keys, to move. The cell with the outline is the one your keys act on.",
        "Scroll sideways to see more columns.",
        can.pages && "Use the page buttons below the grid to see more rows.",
      ]),
      section("headers", "Column headers", [
        can.clickSelects && "Click a column's name to select the whole column.",
        can.sort &&
          (can.clickSelects
            ? "Point at a header and click its sort button to sort by it."
            : "Click a column's name to sort by it."),
        can.filter &&
          "Point at a header and click its filter button to show only some rows.",
        can.columnMenu &&
          (can.menuButton
            ? "Right-click a header, or use its ⋮ button, for everything you can do with the column."
            : "Right-click a header for everything you can do with the column."),
      ]),
      section("menus", "Menus", [
        can.cellMenu &&
          "Right-click a cell for what you can do with it, such as copying.",
      ]),
      section(
        "start-keys",
        "Good keys to start with",
        [],
        [
          keys.move[0],
          can.openRows && press("Open the item in the row", "Enter"),
          can.edit && press("Edit the cell", "Enter"),
          can.undo && press("Undo", "Mod+Z"),
          can.find && press("Find", "Mod+F"),
          press("Open this help", "Mod+/"),
        ]
      ),
    ]),
    topic("shortcuts", "Keyboard shortcuts", [
      section("move", "Move", [], keys.move),
      section("header", "Column headers", [], keys.header),
      section("select", "Select", [], keys.select),
      section("copy", "Copy and paste", [], keys.copy),
      section("fill", "Fill", [], keys.fill),
      section("edit", "Edit", [], keys.edit),
      section("rows", "Rows", [], keys.rows),
      section("other", "Menus, find and help", [], keys.other),
    ]),
    topic("sort-filter", "Sort, filter and find", [
      section("sort", "Sort", [
        can.sort &&
          "Sort by a column from its header. Again reverses the order, and a third time removes the sort.",
        can.multiSort &&
          (can.multiSort === "ctrl"
            ? "Hold Ctrl, or Cmd on a Mac, while you click to sort by more than one column."
            : "Hold Shift while you click to sort by more than one column."),
      ]),
      section("filter", "Filter", [
        can.filter &&
          "Open the filter in a column's header, then choose values or type a condition.",
        can.filter &&
          "The filter button stays in view, in color, while a column is filtered.",
        can.filterRow &&
          "Type in the row under the headers to filter as you go.",
      ]),
      section("find", "Find", [
        can.find &&
          "Find looks for text in the cells and moves to each match. It hides nothing.",
      ]),
    ]),
    topic("columns", "Columns", [
      section("size", "Change the width", [
        can.resize && "Drag the edge of a header.",
        can.resize &&
          can.columnMenu &&
          "Auto-size in the column menu fits the width to the content.",
      ]),
      section("order", "Move a column", [
        can.reorder && "Drag its header to a new place.",
        can.reorder &&
          "With the keyboard: focus the header, press Space, move with the arrow keys, and press Space again. Escape cancels.",
      ]),
      section("column-menu", "Hide and pin", [
        can.columnMenu &&
          "The column menu can hide a column, or pin it so it stays in view while you scroll.",
      ]),
      section("column-groups", "Column groups", [
        can.columnGroups &&
          "Some headers span several columns. Those with an arrow can be collapsed.",
      ]),
    ]),
    topic("rows", "Rows and groups", [
      section("tick", "Tick rows", [
        can.tickRows && "Use the checkboxes at the start of the rows.",
        can.tickRows && "Hold Shift to tick all the rows in between.",
      ]),
      section("expand", "Open and close rows", [
        can.expand &&
          "Click the arrow at the start of a row to open or close it.",
      ]),
      section("group", "Group rows", [
        can.group &&
          can.columnMenu &&
          "Group by a column from its menu. Rows with the same value then come together.",
      ]),
      section("drag", "Move a row", [
        can.dragRows && "Drag it by the handle at its start.",
        can.dragRows &&
          "With the keyboard: focus the handle's cell, press Space, move with the arrow keys, and press Space again. Escape cancels.",
      ]),
    ]),
    topic(
      "select-copy",
      can.fill ? "Select, copy and fill" : "Select and copy",
      [
        section("ranges", "Select cells", [
          can.ranges &&
            "Drag over the cells, or hold Shift and press the arrow keys.",
          can.ranges && "Hold Ctrl, or Cmd on a Mac, to add another selection.",
        ]),
        section("copy-paste", "Copy and paste", [
          "Copied cells can be pasted in Excel and Google Sheets.",
          can.edit && "Pasting changes only cells you can edit.",
          can.undo && "One undo takes back everything you pasted.",
        ]),
        section(
          "fill-cells",
          "Fill cells",
          [
            can.fill &&
              "Drag the small square on the corner of the selection over the cells to fill.",
            can.fill &&
              "One cell is copied. Several cells with a pattern, such as 1, 2, 3, are continued.",
            can.fill &&
              "With the keyboard, hold Alt (Option on a Mac) and Shift, press an arrow key for each cell, then let go.",
          ],
          keys.fill
        ),
      ]
    ),
    topic("editing", can.undo ? "Edit and undo" : "Edit", [
      section("edit-cell", "Change a value", [
        can.edit &&
          "Double-click a cell, or start typing to replace its value.",
        can.edit &&
          "Some cells can't be edited. Nothing happens when you type there.",
        can.rowEdit &&
          "The whole row opens for editing. Its changes are saved together.",
        can.draft &&
          "Changes wait until you choose Save. Cancel drops all of them.",
      ]),
      section("clear", "Empty cells", [
        can.edit &&
          "Press Delete to empty all the selected cells you can edit.",
        can.undo && "Undo brings the values back.",
      ]),
      section("undo", "Undo", [
        can.undo &&
          "Undo takes back your last action, however many cells it changed.",
      ]),
      section("formulas", "Formulas", [
        can.formulas &&
          "In cells that allow it, type = to start a formula, such as =SUM(D1:D6).",
      ]),
    ]),
    topic("accessibility", "Accessibility", [
      section(
        "keyboard-only",
        "Without a mouse",
        [
          can.byRow
            ? "Press Tab to reach the grid. It takes you to the row you were on last, or to the first header. One row or header at a time has the focus, with an outline around it."
            : "Press Tab to reach the grid. It takes you to the cell you were on last, or to the first header. One cell or header at a time has the focus, with an outline around it.",
          can.byRow
            ? "Arrow Up and Arrow Down move between rows. Arrow Right goes into a row, where the arrow keys move between its cells and Enter presses a button or link. Escape goes back to the row. Tab goes on past the grid, however many rows it has."
            : "The arrow keys move between cells. Tab goes on past the grid, however many cells it has.",
          "The buttons beside the grid work the same way: Tab reaches them, and the arrow keys move between them. Enter opens a panel and goes into it, and Escape closes it.",
          "Press Arrow Up from the first row to reach the headers, and Enter to use the buttons inside one.",
          can.reorder &&
            "Columns can be moved with the keyboard as well as by dragging.",
          can.dragRows &&
            "Rows can be moved with the keyboard as well as by dragging.",
          "Escape closes a menu or popup and takes you back to where you were.",
        ],
        [
          keys.move[0],
          press("Go into the header to use its buttons", "Enter"),
          can.columnMenu && press("Open the column menu", "Shift+F10"),
          can.cellMenu && press("Open the cell menu", "Shift+F10"),
          press("Open this help", "Mod+/"),
        ]
      ),
      section("screen-readers", "With a screen reader", [
        "The grid is announced as a grid, with the row and column you are on. If your keys don't move between cells, switch your screen reader to focus mode or forms mode.",
        can.sort &&
          "Headers say how their column is sorted, and a new sort is read out.",
        can.filter && "The filter button says when its column is filtered.",
        can.ranges && "Selected cells are announced as selected.",
        can.find && "Find reads out which match you are on.",
        can.edit &&
          "A value that isn't accepted is read out with the reason, and its cell is marked as invalid.",
        (can.reorder || can.dragRows) &&
          "While you move a column or row, its new place is read out.",
      ]),
      section("comfort", "Easier to see and use", [
        "If your device is set to reduce motion, rows and columns move without animation.",
        "On a touch screen, the buttons in the headers always show.",
        can.sort && "An arrow in the header shows how its column is sorted.",
        can.filter &&
          "The filter button changes shape as well as color while its column is filtered.",
      ]),
      section("problems", "If something doesn't work for you", [
        "Tell the people who run this page which browser and assistive technology you use, and what you were trying to do.",
      ]),
    ]),
    topic("views-export", can.views ? "Views and export" : "Export", [
      section("views", "Saved views", [
        can.views &&
          "Open Views at the side of the grid to switch between saved arrangements of columns, filters and sorting.",
        can.views &&
          !!grid.options.setViews &&
          "Save the way the grid looks now under a name, and star the view to open with.",
      ]),
      section("export", "Export", [
        can.csv &&
          can.cellMenu &&
          "Right-click a cell and choose Export to CSV to download the rows.",
      ]),
    ]),
  ].filter(({ sections }) => sections.length > 0)
}
