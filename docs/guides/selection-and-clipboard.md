# Selection and clipboard

The Grid has two kinds of selection: ticked rows, and [Cell Ranges](../concepts.md#the-focused-cell-and-cell-ranges).

## Select rows

`enableRowSelection` adds a column of checkboxes. Shift+click ticks a range.

```tsx
import { DataGrid, type RowSelectionState } from "@prt-ts/advance-data-grid"
import { useState } from "react"

export function SelectableOrders() {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  return (
    <>
      <p>{Object.keys(rowSelection).length} selected</p>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        enableRowSelection
        state={{ rowSelection }}
        onRowSelectionChange={setRowSelection}
      />
    </>
  )
}
```

- Pass a function to choose which rows can be ticked: `enableRowSelection={(row) => row.original.inStock}`.
- The checkbox in the header ticks the rows that match the filters. Set `rowSelectAllScope="all"` to tick every row.

## Select cells

This works without any setup. Drag, Shift+click or press Shift with the arrow keys. Ctrl or Cmd adds another range.

| To                                                | Set                                        |
| ------------------------------------------------- | ------------------------------------------ |
| Show count, sum and average of the selected cells | `statusBar`                                |
| Allow one cell at a time only                     | `enableCellRangeSelection={false}`         |
| Turn cell selection off                           | `enableCellSelection={false}`              |
| Keep a column out of ranges                       | `enableCellSelection: false` on the column |

The drag handle and checkbox columns are never part of a range.

If your users work with whole rows, use [Row Navigation](rows.md#open-a-row-on-click) instead.

## Select whole columns

Ctrl+Space selects the Focused Cell's column, Shift+Space its row, and Ctrl+A every cell. The column menu has the same action.

With `enableColumnSelection`, a click on a header selects its column, and a button in the header sorts. A click on a Column Group's header selects all its columns. Another click unselects, and leaves nothing selected.

## Copy and paste

Ctrl+C, Ctrl+X and Ctrl+V (Cmd on a Mac) work with Excel and Google Sheets.

- Pasting writes to [editable columns](editing.md#make-columns-editable) only, and turns text into the column's data type.
- One paste is one undo step.
- `copyHeaders` adds the column headers to what is copied.
- `onPasteRejected` tells you which cells kept their value, and why.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  copyHeaders
  onPasteRejected={(rejected) =>
    console.log(`${rejected.length} cells were not pasted`)
  }
/>
```

## Fill cells

`enableFillHandle` shows a small square on the corner of the selection. Dragging it copies the values, or continues a series such as 1, 2, 3 or a run of dates. Ctrl+D fills down and Ctrl+R fills right. Alt+Shift with the arrow keys fills any number of cells in any direction; see [Keyboard shortcuts](keyboard.md#copy-and-fill).

Delete empties the selected editable cells, as one undo step. `onEditTransaction` gets it with `source: "clear"` and `null` as the new values, `false` for a checkbox or switch, or an empty list for multi-select and tags cells. Columns with `editorClearable: false` keep their value.

## Change the right-click menu

`cellMenuItems` gets the built-in items and returns the ones to show.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  cellMenuItems={(items, { cell }) => [
    ...items,
    {
      id: "open",
      label: "Open order",
      group: "mine",
      onSelect: () => window.open(`/orders/${cell.row.id}`),
    },
  ]}
/>
```

`enableCellMenu={false}` turns the menu off.
