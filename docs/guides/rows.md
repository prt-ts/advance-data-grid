# Rows

## Show rows in pages

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  enablePagination
  initialState={{ pagination: { pageIndex: 0, pageSize: 50 } }}
  pageSizeOptions={[25, 50, 100]}
/>
```

Pages change only what is shown:

- Ticked rows, selected columns and Cell Ranges stay selected on other pages.
- Search, find, totals and exports cover every page.
- A new sort or filter goes back to the first page. An edit stays on the page.
- A row being edited stays in view on every page until it is saved or cancelled.

For pages from a server, see [Load rows from a server](server-data.md#use-page-numbers).

## Pin rows

Pinned rows stay at the top or bottom. Users pin from the cell menu. Pin from the start with row ids:

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  initialState={{ rowPinning: { top: ["o1"], bottom: [] } }}
/>
```

## Let users drag rows

`onRowMove` tells you where the row went. Keep the new order with `applyRowMove`.

```tsx
import { applyRowMove, DataGrid } from "@prt-ts/advance-data-grid"
import { useState } from "react"

export function SortableOrders() {
  const [rows, setRows] = useState(orders)
  return (
    <DataGrid
      aria-label="Orders"
      data={rows}
      columns={columns}
      getRowId={(order) => order.id}
      enableRowDragging
      onRowMove={(move) => setRows((old) => applyRowMove(old, move))}
    />
  )
}
```

From the keyboard: focus the drag handle's cell, press Space, move with the arrow keys and press Space again. Dragging is off while rows are sorted or grouped.

## Set the row height

| `rowHeight` | Result                                                                    |
| ----------- | ------------------------------------------------------------------------- |
| A number    | Every row has that height in pixels                                       |
| A function  | You choose per row, for example `(row) => (row.original.notes ? 72 : 36)` |
| `"auto"`    | Rows grow with their content                                              |

For long text, use `rowHeight="auto"` with `wrapText: true` on the column. To change the height and spacing of the whole Grid, use [`density`](appearance.md#density).

## Show details under a row

`renderDetailRow` draws the Detail Row of an open row. It can hold anything, often another Grid.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  renderDetailRow={({ row }) => <OrderLines orderId={row.original.id} />}
  getRowHasDetail={(row) => row.original.quantity > 0}
/>
```

Opening a row from the keyboard goes into its Detail Row, to the first control there. Tab stays inside until Escape goes back to the row. A Detail Row with nothing to focus leaves the focus on the row.

## Show Tree Data

Use one of these when rows have their own hierarchy.

```tsx
interface Folder {
  id: string
  name: string
  children?: Folder[]
}
const folders: Folder[] = [
  { id: "a", name: "Home", children: [{ id: "b", name: "Photos" }] },
]
const staff = [
  { name: "Ada", path: ["ada"] },
  { name: "Grace", path: ["ada", "grace"] },
]

const nested = (
  <DataGrid
    aria-label="Folders"
    data={folders}
    columns={[{ accessorKey: "name", header: "Name" }]}
    getRowId={(folder) => folder.id}
    getSubRows={(folder) => folder.children}
  />
)
const flat = (
  <DataGrid
    aria-label="Staff"
    data={staff}
    columns={[{ accessorKey: "name", header: "Name" }]}
    getDataPath={(person) => person.path}
    initialState={{ expanded: true }}
  />
)
```

- `getSubRows`: each row holds its children.
- `getDataPath`: rows are a flat list, and each knows its path from the root.

## Loading and empty

`loading` shows a Loading Skeleton shaped like your columns. `emptyState` replaces the message shown when there are no rows.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  loading={orders.length === 0}
  emptyState={({ reason }) =>
    reason === "no-matches" ? "Nothing matches" : "No orders yet"
  }
/>
```
