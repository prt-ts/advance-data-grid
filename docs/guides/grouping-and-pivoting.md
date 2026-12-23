# Grouping and pivoting

## Group rows

`groupPanel` shows a bar above the Grid. Users drag headers into it to group by them.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  groupPanel
  initialState={{ grouping: ["status"], expanded: true }}
/>
```

`expanded: true` opens every group. Leave it out to start closed. Set `enableGrouping: false` on a column to keep it out.

## Choose the totals

Each Group Row shows an Aggregation of its rows. Number columns show a sum unless you choose another with `aggregationFn`.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "status", header: "Status" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
  {
    accessorKey: "price",
    header: "Average price",
    dataType: "currency",
    aggregationFn: "mean",
  },
]
```

The common ones are `"sum"`, `"mean"`, `"count"`, `"min"`, `"max"`, `"first"` and `"last"`. Users can switch in the column menu. `aggregationOptions` on the column sets what that menu offers.

## Add a grand total

`grandTotalRow="bottom"` (or `"top"`) adds a row with the totals of all rows. It works without grouping too.

## Write your own Aggregation

Give it a name in `aggregationFns` and use the name in a column.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={[
    { accessorKey: "status", header: "Status" },
    {
      accessorKey: "price",
      header: "Price",
      dataType: "currency",
      aggregationFn: "average paid",
    },
  ]}
  aggregationFns={{
    "average paid": {
      label: "Average paid",
      aggregate: ({ rows }) => {
        const all = rows.map((row) => row.original as Order)
        const units = all.reduce((sum, order) => sum + order.quantity, 0)
        const paid = all.reduce(
          (sum, order) => sum + order.quantity * order.price,
          0
        )
        return units ? paid / units : undefined
      },
    },
  }}
/>
```

## Build a pivot

In Pivot Mode the values of one column become new columns. This one has a row for each product, a column for each status and quantities in the cells:

```tsx
<DataGrid
  aria-label="Quantity by product and status"
  data={orders}
  columns={columns}
  initialState={{
    grouping: ["product"],
    pivot: { enabled: true, columns: ["status"], values: ["quantity"] },
  }}
/>
```

- `grouping` makes the rows.
- `pivot.columns` makes the new columns.
- `pivot.values` fills the cells, each with its column's Aggregation.

`pivotTotals={false}` removes the total columns.

To let users build the pivot themselves, add the pivot panel to the side panel:

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  sidePanel={{ panels: ["columns", "filters", "pivot"] }}
/>
```
