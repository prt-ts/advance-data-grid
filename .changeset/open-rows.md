---
"@prt-ts/advance-data-grid": minor
---

Grids whose rows open something can now work by row instead of by cell. Set `navigationMode="row"`, and handle `onRowActivate` to open the item:

```tsx
<DataGrid
  navigationMode="row"
  onRowActivate={(row) => router.push(`/orders/${row.original.id}`)}
/>
```

- A click anywhere on the row, or Enter, calls `onRowActivate`. It gets the event too, so you can open a new tab on Ctrl or Cmd.
- The arrow keys move between rows, and the outline is around the row. Space ticks it when `enableRowSelection` is on.
- Right goes into the row: the arrow keys then move between its cells, and Enter presses a cell's button or link. Escape comes back to the whole row.
- Buttons, links, checkboxes and drag handles in a row keep their own clicks. Selecting text doesn't open the row. Group Rows open and close.
- Cell Ranges, the Fill Handle and editing are off, and copy takes the whole row.

Users can switch between cells and rows with **Navigate by** in the Properties panel. It is saved with the layout. To leave it out, remove the `navigationMode` item with `propertyItems`.

Grids that don't set `navigationMode` go by cell, as before.
