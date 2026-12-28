# Concepts

Read this once from top to bottom. Each part builds on the one before.

The examples share a list of `orders` and its `columns`, like those in the [quick start](quick-start.md#3-show-a-grid).

## Why a Grid

An HTML table with 50 rows is easy. Then someone asks for 100,000 rows, sorting by three columns, copy and paste from Excel, undo, and full keyboard use. Each of these is hard on its own, and harder together.

The **Grid** does all of it and keeps the parts working together. Undo knows about paste. Paste knows about filters. Selection survives sorting.

## Columns and data types

A row holds raw values, such as `0.15` or `"2026-03-01"`. People want to read `15%` and `Mar 1, 2026`.

A column's `dataType` says what its values are. From that one setting the Grid picks the format, the alignment, the filter, the Cell Editor and how pasted text is read.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "discount", header: "Discount", dataType: "percent" },
  { accessorKey: "orderedOn", header: "Ordered on", dataType: "date" },
]
```

The built-in types are listed in [Columns](guides/columns.md#choose-a-data-type).

## Rows on screen

Drawing 100,000 rows would freeze the page. The Grid draws only the rows and columns you can see, plus a few around them. This is why it needs a height.

It also means the browser's own Ctrl+F can't see every row. The Grid opens [its own find](guides/sorting-and-filtering.md#find-text) instead.

## Row ids

After a sort, "row 3" is a different order. The Grid needs a name for each row that never changes.

`getRowId` gives it one. Selection, edits, undo and formulas all use it. Always set it to a real id from your data.

## State

The Grid remembers its sort, filters, widths, selection and more. This is its **state**, and it looks after it for you.

Set where a part of the state starts with `initialState`:

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  initialState={{
    sorting: [{ id: "price", desc: true }],
    columnPinning: { start: ["product"], end: [] },
  }}
/>
```

Sometimes your app needs to hold a part itself, for example to put the sort in the URL. Pass it in `state` and update it in the matching `on…Change`:

```tsx
import { DataGrid, type SortingState } from "@prt-ts/advance-data-grid"
import { useState } from "react"

export function SortedOrders() {
  const [sorting, setSorting] = useState<SortingState>([])
  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      state={{ sorting }}
      onSortingChange={setSorting}
    />
  )
}
```

Hold only the parts you need. The Grid keeps the rest.

## Row Models

Sorting in the browser is fast until the data no longer fits there. Where rows live decides who does the work.

- **Client Row Model**: you pass all rows as `data`. The Grid sorts, filters and groups them.
- **Server Row Model**: you pass a **Data Source** as `dataSource`. The Grid asks it for the rows it needs, and your server sorts, filters and groups.

A Grid uses exactly one. Start with `data`, and move to a [Data Source](guides/server-data.md) when the rows are too many to load.

## The Focused Cell and Cell Ranges

A Grid with 1,000 tab stops is unusable from the keyboard. So one cell at a time takes the keys: the **Focused Cell**. The arrow keys move it.

A **Cell Range** is a block of cells selected together. It starts at the Focused Cell. Copy, paste, fill and charts all work on it. See [Selection and clipboard](guides/selection-and-clipboard.md).

Some Grids are lists, where a row is one thing to open. There, **Row Navigation** puts the focus on whole rows. See [Open a row on click](guides/rows.md#open-a-row-on-click).

## Edit Transactions

Pasting 200 cells is one action to the user. Undo should take it back in one step.

An **Edit Transaction** holds every change made by one action: an edit, a paste, a fill or an undo. The Grid gives it to you in `onEditTransaction`:

```tsx
import { applyEditTransactionToRows, DataGrid } from "@prt-ts/advance-data-grid"
import { useState } from "react"

export function EditableOrders() {
  const [rows, setRows] = useState(orders)
  return (
    <DataGrid
      aria-label="Orders"
      data={rows}
      columns={columns}
      getRowId={(order) => order.id}
      onEditTransaction={(transaction) =>
        setRows((old) =>
          applyEditTransactionToRows(old, transaction, (order) => order.id)
        )
      }
    />
  )
}
```

By default **you** own the rows, so an edit shows only after you apply it.

## The Draft

Saving after every key press isn't always right. Users may want to change ten cells and then press Save.

The **Draft** holds changes that aren't saved yet. A changed cell is a **Dirty Cell** and gets a small mark. The **Commit Mode** decides when the Draft is saved: `"immediate"` after each action, or `"batch"` when the user presses Save. Invalid values wait in the Draft too. See [Editing](guides/editing.md#save-in-batches).

## Three ways to use the package

| You want                                         | Use                                                                                         |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| A complete Grid                                  | `<DataGrid>` with props                                                                     |
| Your own arrangement of toolbar, grid and panels | `useDataGrid` and the [building blocks](guides/custom-layout.md#arrange-the-parts-yourself) |
| Your own markup                                  | `useDataGrid` from the [`/headless` entry](guides/custom-layout.md#use-only-the-logic)      |

All three share the same options, state and [methods](reference/grid-methods.md). You can move from one to the next without starting over.
