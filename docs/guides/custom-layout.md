# Build your own layout

`<DataGrid>` covers most needs. Go further when you want your own toolbar, or your own markup.

## Give the Grid a title

`title` and `description` show at the start of the bar above the Grid. Each takes text, elements, or a function that gets the Grid and its row counts.

```tsx
<DataGrid
  title="Orders"
  description={({ rows }) => `${rows?.shown ?? 0} orders`}
  data={orders}
  columns={columns}
  quickSearch
/>
```

- The title also names the Grid for screen readers, so you can leave `aria-label` out.
- With a title, the [Group Panel](grouping-and-pivoting.md) gets its own line below. Leave `groupPanel` out to group from the column menu only.

## Draw the header yourself

`toolbar` takes a function that draws the whole bar. Place the pieces from `parts` in any order, and add your own. A piece you place shows without its own prop: `parts.quickSearch` works without `quickSearch`.

```tsx
<DataGrid
  title="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  enableRowSelection
  toolbar={({ grid, parts }) => (
    <>
      {parts.title}
      {parts.quickSearch}
      <button type="button" onClick={() => grid.clearRowSelection()}>
        Clear {grid.getSelectedRowIds().length} selected
      </button>
      {parts.exportMenu}
    </>
  )}
/>
```

| `parts`                          | What it shows                                                                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`                          | The `title` and `description`                                                                                                                |
| `groupPanel`                     | The Group Panel                                                                                                                              |
| `quickSearch`, `advancedFilter`  | The search box and the Advanced Filter button                                                                                                |
| `undoRedo`                       | Undo and Redo                                                                                                                                |
| `rowEditActions`, `draftActions` | Save and Cancel with `editMode="row"`, Save and Discard with `commitMode="batch"`; otherwise nothing, and nothing with `editActions={false}` |
| `exportMenu`                     | The export menu: CSV, and Excel with `excelExport`                                                                                           |

See the [header example](../../apps/web/examples/header-templates.tsx).

## Draw the footer yourself

`statusBar` and `pagination` take a function that draws the content below the Grid. It gets the numbers, the Grid and the built-in pieces in `parts`. Leave a piece out, move it, or draw your own.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  enablePagination
  statusBar={({ rows, parts }) => (
    <>
      <strong>{rows?.total} orders</strong>
      {parts.figures}
    </>
  )}
  pagination={({ grid, pageIndex, pageCount, parts }) => (
    <>
      {parts.pageSize}
      Page {pageIndex + 1} of {pageCount}
      <button type="button" onClick={() => grid.nextPage()}>
        More
      </button>
    </>
  )}
/>
```

| Function     | Numbers                                                              | `parts`                      |
| ------------ | -------------------------------------------------------------------- | ---------------------------- |
| `statusBar`  | `rows`, `summary`                                                    | `rows`, `figures`            |
| `pagination` | `pageIndex`, `pageCount`, `pageSize`, `firstRow`, `lastRow`, `total` | `pageSize`, `range`, `pages` |

With a Data Source that hasn't said how many rows there are, `rows` and `total` are undefined and `pageCount` is -1.

To change only the words, use [`text`](appearance.md). See the [footer example](../../apps/web/examples/footer-templates.tsx).

## Arrange the parts yourself

`useDataGrid` takes the same options as `<DataGrid>` and returns the Grid. Give it to the building blocks.

```tsx
import {
  createRowSelectionColumn,
  DataGridBody,
  DataGridHeader,
  DataGridPagination,
  DataGridQuickSearch,
  DataGridRoot,
  DataGridStatusBar,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"

const withCheckboxes = [createRowSelectionColumn<Order>(), ...columns]

export function CustomOrders() {
  const grid = useDataGrid({
    data: orders,
    columns: withCheckboxes,
    getRowId: (order) => order.id,
    enableRowSelection: true,
    enablePagination: true,
  })
  return (
    <section>
      <header>
        <DataGridQuickSearch grid={grid} />
        <button type="button" onClick={() => grid.clearRowSelection()}>
          Clear {grid.getSelectedRowIds().length} selected
        </button>
      </header>
      <DataGridRoot grid={grid} aria-label="Orders" style={{ height: 500 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <DataGridStatusBar grid={grid} />
      <DataGridPagination grid={grid} />
    </section>
  )
}
```

- `DataGridHeader` and `DataGridBody` go inside `DataGridRoot`. Everything else can go anywhere, with a `grid` prop.
- For a bar like the one of `<DataGrid>`, put `DataGridTitle` and your controls in `DataGridToolbar`, and pass it as the `toolbar` of `DataGridRoot`.
- Add the checkbox and drag handle columns yourself, with `createRowSelectionColumn` and `createRowDragColumn`. `<DataGrid>` does this for you.

All parts are listed in [Exports](../reference/exports.md).

## Call the Grid from code

The object from `useDataGrid` has a method for everything a user can do:

```tsx
grid.setSorting([{ id: "price", desc: true }])
grid.setFocusedCell("o1", "product")
grid.startEditing("o1", "product")
grid.undo()
grid.selectAllRows("filtered")
grid.getColumn("price")?.pin("end")
```

See [Grid methods](../reference/grid-methods.md).

## Use only the logic

The `/headless` entry has no components and no styles. Draw everything yourself:

```tsx
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"

export function PlainOrders() {
  const grid = useDataGrid({ data: orders, columns })
  return (
    <ul>
      {grid.getRowModel().rows.map((row) => (
        <li key={row.id}>{String(row.getValue("product"))}</li>
      ))}
    </ul>
  )
}
```

You then take care of drawing only the rows in view (`useDataGridVirtualizer` helps), keyboard focus and accessibility.
