# Columns

A column needs an `accessorKey` (the field to read) and a `header`. Every setting is listed in [Column options](../reference/column-options.md).

## Choose a data type

| `dataType`         | Shows              | Filter                   | Editor               |
| ------------------ | ------------------ | ------------------------ | -------------------- |
| `"text"` (default) | The value          | Text conditions          | Text                 |
| `"number"`         | `1,234.5`          | Number conditions        | Number               |
| `"currency"`       | `$1,234.50`        | Number conditions        | Currency             |
| `"percent"`        | `0.15` as `15%`    | Number conditions        | Percent              |
| `"date"`           | `Mar 1, 2026`      | Date conditions          | Date picker          |
| `"datetime"`       | Date and time      | Date and time conditions | Date and time picker |
| `"time"`           | `2:30 PM`          | Text conditions          | Time picker          |
| `"boolean"`        | Yes or No          | Yes or No                | Checkbox             |
| `"select"`         | The value          | List of values           | Select               |
| `"sparkline"`      | A summary in words | Text conditions          | None                 |

Numbers and dates follow the user's language. Set `locale` on the Grid to fix it. A date stored as text, such as `"2026-03-04"`, is that day in every time zone.

## Change the format

`formatOptions` goes to the browser's `Intl` formatter. `format` replaces it.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    formatOptions: { currency: "EUR" },
  },
  {
    accessorKey: "quantity",
    header: "Quantity",
    dataType: "number",
    format: (value) => `${value} pcs`,
  },
]
```

## Show a calculated value

Use `accessorFn` with an `id`. The column sorts, filters and exports like any other.

```tsx
const total: DataGridColumnDef<Order> = {
  id: "total",
  header: "Total",
  accessorFn: (order) => order.quantity * order.price,
  dataType: "currency",
}
```

## Draw your own cell

`cell` returns what the cell shows. Sorting, filtering and export still use the value.

```tsx
const status: DataGridColumnDef<Order> = {
  accessorKey: "status",
  header: "Status",
  cell: ({ getValue }) => <strong>{String(getValue())}</strong>,
}
```

For a small trend chart in each cell, use `sparklineCell` on a column that holds an array of numbers:

```tsx
import { sparklineCell } from "@prt-ts/advance-data-grid"

const trend: DataGridColumnDef<{ sales: number[] }> = {
  accessorKey: "sales",
  header: "Trend",
  dataType: "sparkline",
  cell: sparklineCell({ type: "area" }),
}
```

## Set the width

`size` is the width in pixels. Users drag a header's edge to resize, or double-click it to fit the content.

When the Grid is wider than its columns, they stretch to fill it. Set `fillWidth={false}` to stop that. Set `enableResizing: false` on a column to lock its width.

## Pin columns

Pinned columns stay in view while the rest scroll sideways.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  initialState={{
    columnPinning: { start: ["product"], end: ["price"] },
  }}
/>
```

Tick boxes and drag handles stay outside the columns users pin to the start.

To keep a column of your own at an edge, set `fixed: "start"` or `fixed: "end"` on it. You can fix several. They are always pinned, in the order you define them, and users can't move or unpin them. Columns that users pin go inside them.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Order", fixed: "start" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "status", header: "Status", fixed: "end" },
]
```

## Reorder and hide columns

Users drag headers to reorder, and hide columns from the column menu or the side panel (`sidePanel`).

| To                              | Set                                                     |
| ------------------------------- | ------------------------------------------------------- |
| Start with a column hidden      | `initialState={{ columnVisibility: { notes: false } }}` |
| Keep a column from being hidden | `enableHiding: false` on the column                     |
| Lock a column's place           | `enableReordering: false` on the column                 |
| Turn reordering off             | `enableColumnReordering={false}` on the Grid            |

## Group columns under a header

A Column Group has `columns` instead of a field. With `collapsible`, users can fold it to a summary.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  {
    id: "sale",
    header: "Sale",
    collapsible: true,
    columns: [
      {
        accessorKey: "quantity",
        header: "Quantity",
        columnGroupShow: "expanded",
      },
      { accessorKey: "price", header: "Price", columnGroupShow: "expanded" },
      {
        id: "total",
        header: "Total",
        accessorFn: (order) => order.quantity * order.price,
        columnGroupShow: "collapsed",
      },
    ],
  },
]
```

## Merge cells

`spanRows` joins equal values that follow each other. `spanColumns` returns how many columns a cell covers.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "status", header: "Status", spanRows: true },
  {
    accessorKey: "product",
    header: "Product",
    spanColumns: ({ row }) => (row.original.quantity === 0 ? 2 : 1),
  },
]
```

## Change the column menu

`columnMenuItems` gets the built-in items and returns the ones to show.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  columnMenuItems={(items, { column }) => [
    ...items.filter((item) => item.id !== "hide"),
    {
      id: "log",
      label: "Log column",
      group: "mine",
      onSelect: () => console.log(column.id),
    },
  ]}
/>
```

`columnMenu` replaces the whole menu with your own content.

## Flash changed cells

Set `enableCellFlash: true` on a column. A cell lights up briefly when new `data` changes its value. This suits live prices.

## Add a data type

Name it in `dataTypes` on the Grid, then use the name in a column.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={[{ accessorKey: "quantity", header: "Weight", dataType: "weight" }]}
  dataTypes={{
    weight: {
      format: (value) => (value == null ? "" : `${value} kg`),
      align: "end",
      filterType: "number",
      cellEditor: "number",
      exportAs: "number",
    },
  }}
/>
```
