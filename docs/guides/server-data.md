# Load rows from a server

Use this when there are too many rows to load at once. The Grid asks a **Data Source** for rows as the user scrolls, and your server sorts, filters and groups. See [Row Models](../concepts.md#row-models).

## Write a Data Source

A Data Source is an object with `getRows`. Pass it as `dataSource` instead of `data`.

```tsx
import {
  DataGrid,
  type DataGridDataSource,
  type DataGridRowsResult,
} from "@prt-ts/advance-data-grid"

const dataSource: DataGridDataSource<Order> = {
  getRows: async ({ signal, ...request }) => {
    const response = await fetch("/api/orders/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    })
    if (!response.ok) throw new Error("Could not load orders")
    return (await response.json()) as DataGridRowsResult<Order>
  },
}

export function ServerOrders() {
  return (
    <DataGrid
      aria-label="Orders"
      dataSource={dataSource}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 600 }}
    />
  )
}
```

- Create the Data Source once, outside the component or in `useMemo`. A new one clears the loaded rows.
- When `getRows` fails, the Grid shows a message with a retry button.

## What your server receives

| Field                   | Meaning                                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| `startRow`, `endRow`    | Which rows, from 0. `endRow` isn't included                                                                 |
| `sorting`               | `[{ id, desc }]`, first column first                                                                        |
| `columnFilters`         | `[{ id, value }]`. The value is a [Condition or Set Filter](sorting-and-filtering.md#set-filters-from-code) |
| `quickSearch`           | The search text                                                                                             |
| `advancedFilter`        | The Advanced Filter, or `null`                                                                              |
| `grouping`, `groupKeys` | See [grouping](#group-on-the-server)                                                                        |

## What your server returns

| Field      | Meaning                                                      |
| ---------- | ------------------------------------------------------------ |
| `rows`     | The rows asked for. Fewer than asked for means the end       |
| `rowCount` | How many rows match in total. Leave it out if you don't know |

Treat every field as untrusted input. Check column ids against a list you allow, and never put them straight into SQL.

## Use page numbers

`serverPaging` loads one page at a time. Requests then also carry `pageIndex` and `pageSize`.

```tsx
<DataGrid
  aria-label="Orders"
  dataSource={{ getRows: async () => ({ rows: orders, rowCount: 1000 }) }}
  columns={columns}
  serverPaging
  initialState={{ pagination: { pageIndex: 0, pageSize: 50 } }}
/>
```

Without it, rows load in blocks of 100. Change that with `serverBlockSize`.

## List the values of a Set Filter

Without help, a Set Filter only knows the rows already loaded. Add `getSetFilterValues` to the Data Source to list them all:

```tsx
import type {
  DataGridDataSource,
  DataGridSetFilterValue,
} from "@prt-ts/advance-data-grid"

const getSetFilterValues: DataGridDataSource<Order>["getSetFilterValues"] =
  async ({ columnId, signal }) => {
    const response = await fetch(`/api/orders/values/${columnId}`, { signal })
    return (await response.json()) as DataGridSetFilterValue[]
  }
```

## Group on the server

When users group, the Grid asks for one level at a time.

1. `grouping: ["status", "product"]` and `groupKeys: []` asks for one row per status.
2. The user opens "Open". `groupKeys: ["Open"]` asks for its products.
3. `groupKeys: ["Open", "Desk"]` asks for the orders themselves.

Rows at levels 1 and 2 are Group Rows. Return the group's value and its totals in the normal fields. `aggregations` names the total wanted for each column. Return `childCounts` to show how many rows each group has.

In Pivot Mode a request also has `pivot`, and the result needs `pivotResultColumns`. The [server pivot example](../../apps/web/examples/server-pivot.tsx) shows one.

## Save edits

Add `save` to the Data Source. Return the cells you refused, with a message for each.

```tsx
import type {
  DataGridDataSource,
  DataGridSaveResult,
} from "@prt-ts/advance-data-grid"

const save: DataGridDataSource<Order>["save"] = async ({ transactions }) => {
  const response = await fetch("/api/orders", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(transactions.flatMap((edit) => edit.changes)),
  })
  if (!response.ok) throw new Error("Could not save")
  // for example { failures: [{ rowId, columnId, error: "Out of stock" }] }
  return (await response.json()) as DataGridSaveResult
}
```

A refused cell shows its message and keeps the user's value. If `save` throws, every cell in the request fails. This works with both [Commit Modes](editing.md#save-in-batches).

## Act on every matching row

The header checkbox can select rows that aren't loaded. So ask for a description of the selection, not a list of rows:

```tsx
const selection = grid.getRowSelectionModel()

if (selection.kind === "rows") {
  console.log("These rows:", selection.rowIds)
} else {
  console.log("Rows matching", selection.filter)
  console.log("except", selection.exceptRowIds)
}
```

## Load again

`grid.refreshServerRows()` clears the loaded rows and asks again. `grid.refreshSetFilterValues()` does the same for filter lists.

## Try it without a server

`createInMemoryDataSource` acts like a server over a plain array. It is good for tests and demos.

```tsx
import { createInMemoryDataSource } from "@prt-ts/advance-data-grid"

const demo = createInMemoryDataSource(orders, {
  delay: 400,
  getRowId: (order) => order.id,
})
```
