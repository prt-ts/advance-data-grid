# Sorting and filtering

Sorting and column filters work without any setup. This page shows how to add more and how to control them.

## Sort

Users click a header to sort. Shift, Ctrl or Cmd with a click sorts by several columns.

| To                                 | Set                                                         |
| ---------------------------------- | ----------------------------------------------------------- |
| Start sorted                       | `initialState={{ sorting: [{ id: "price", desc: true }] }}` |
| Turn off sorting for a column      | `enableSorting: false` on the column                        |
| Choose the key for several columns | `multiSortModifier="shift"` on the Grid                     |
| Allow one sorted column only       | `multiSortModifier="none"` on the Grid                      |

## Filter a column

Every header has a filter button. It shows when you point at the header or move to it with the keyboard, and stays while the column is filtered. On touch screens it always shows. Its filter depends on the [data type](columns.md#choose-a-data-type):

- A **Condition Filter** has one or two conditions, such as "greater than 10 and less than 50".
- A **Set Filter** lists the column's values to tick. Set `filter: "set"` on a column to use it.

The Grid finds the values in your data, so you don't list them. If a cell holds a list, such as tags, each item is one entry. A row shows when any of its items is ticked.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", filter: "set" },
  { accessorKey: "notes", header: "Notes", enableColumnFilter: false },
]
```

## Show filter inputs under the headers

Set `enableFilterRow` on the Grid. Each column gets a small input in a Filter Row.

## Set filters from code

Filters live in the `columnFilters` state. They are plain JSON, so you can save them.

```tsx
import {
  DataGrid,
  type ConditionFilterModel,
  type SetFilterModel,
} from "@prt-ts/advance-data-grid"

const bigOrders: ConditionFilterModel = {
  kind: "condition",
  join: "and",
  conditions: [{ condition: "greaterThan", values: [100] }],
}
const openOnly: SetFilterModel = { kind: "set", values: ["Open"] }

const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    initialState={{
      columnFilters: [
        { id: "quantity", value: bigOrders },
        { id: "status", value: openOnly },
      ],
    }}
  />
)
```

| Values            | Conditions                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Text              | `contains`, `notContains`, `equals`, `notEqual`, `startsWith`, `endsWith`, `blank`, `notBlank`                           |
| Numbers and dates | `equals`, `notEqual`, `lessThan`, `lessThanOrEqual`, `greaterThan`, `greaterThanOrEqual`, `between`, `blank`, `notBlank` |

Boolean columns use `isTrue` and `isFalse`.

## Search every column

`quickSearch` adds a search box above the Grid. It keeps the rows where any column shows the typed text.

## Combine conditions across columns

`advancedFilter` adds a button that opens the Advanced Filter. Users build nested AND and OR groups. Its state is `advancedFilter`:

```tsx
import { DataGrid, type AdvancedFilterModel } from "@prt-ts/advance-data-grid"
import { useState } from "react"

export function FilteredOrders() {
  const [filter, setFilter] = useState<AdvancedFilterModel | null>({
    kind: "group",
    join: "or",
    children: [
      {
        kind: "condition",
        columnId: "quantity",
        condition: "greaterThan",
        values: [100],
      },
      {
        kind: "condition",
        columnId: "status",
        condition: "equals",
        values: ["Urgent"],
      },
    ],
  })
  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      advancedFilter
      state={{ advancedFilter: filter }}
      onAdvancedFilterChange={setFilter}
    />
  )
}
```

A row shows only when it passes the column filters, the search **and** the Advanced Filter.

## Find text

Ctrl+F or Cmd+F opens find while the Grid has focus. It steps through matches without hiding rows. Enter goes to the next match and Shift+Enter to the previous one. Turn it off with `enableFind={false}`.

## Use your own filter

`filterUI` on a column replaces the filter's content. It can set any value, as long as the column's `filterFn` understands it.

```tsx
const quantity: DataGridColumnDef<Order> = {
  accessorKey: "quantity",
  header: "Quantity",
  filterFn: (row, columnId, wanted) =>
    !wanted || Number(row.getValue(columnId)) > 100,
  filterUI: ({ column }) => (
    <button type="button" onClick={() => column.setFilterValue(true)}>
      Only big orders
    </button>
  ),
}
```
