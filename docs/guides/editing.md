# Editing

## Make columns editable

Set `editable` on a column. A function decides cell by cell.

```tsx
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", editable: true },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    editable: ({ row }) => row.original.status !== "Shipped",
  },
]
```

Users double-click, press Enter, or just start typing.

## Keep the edits

By default your app owns the rows, so apply each [Edit Transaction](../concepts.md#edit-transactions) to them:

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
      onEditTransaction={(transaction) => {
        setRows((old) =>
          applyEditTransactionToRows(old, transaction, (order) => order.id)
        )
        // send transaction.changes to your server here
      }}
    />
  )
}
```

Each change has a `rowId`, `columnId`, `oldValue` and `newValue`.

To let the Grid keep the edited values itself, set `editOwnership="uncontrolled"`. You still receive every Edit Transaction.

## Choose the Cell Editor

The [data type](columns.md#choose-a-data-type) picks one. Name another with `cellEditor`:

| `cellEditor`                          | Use it for                         |
| ------------------------------------- | ---------------------------------- |
| `"text"`, `"longText"`                | One line, or many lines in a popup |
| `"number"`, `"currency"`, `"percent"` | Numbers                            |
| `"date"`, `"datetime"`, `"time"`      | Dates and times                    |
| `"checkbox"`, `"switch"`              | Yes or no                          |
| `"select"`, `"multiSelect"`           | One or several of `editorOptions`  |
| `"tags"`                              | Any number of typed words          |
| `"rating"`                            | 1 to 5 stars                       |
| `"colour"`                            | A color (`"color"` works too)      |

```tsx
const status: DataGridColumnDef<Order> = {
  accessorKey: "status",
  header: "Status",
  editable: true,
  cellEditor: "select",
  editorOptions: ["Open", "Shipped", { value: "hold", label: "On hold" }],
}
```

### Search a server for the choices

```tsx
import { createAsyncPickerCellEditor } from "@prt-ts/advance-data-grid"

const product: DataGridColumnDef<Order> = {
  accessorKey: "product",
  header: "Product",
  editable: true,
  cellEditor: createAsyncPickerCellEditor<Order>({
    loadOptions: async (query, { signal }) => {
      const response = await fetch(
        `/api/products?q=${encodeURIComponent(query)}`,
        { signal }
      )
      return (await response.json()) as string[]
    },
  }),
}
```

### Write your own editor

Call `onValueChange` as the value changes. Enter and Tab save it, Escape drops it.

```tsx
import type {
  GridCellEditor,
  GridCellEditorProps,
} from "@prt-ts/advance-data-grid"

function SizeEditor({
  value,
  label,
  onValueChange,
}: GridCellEditorProps<Order, string>) {
  return (
    <input
      autoFocus
      aria-label={label}
      defaultValue={value}
      onChange={(event) => onValueChange(event.target.value.toUpperCase())}
    />
  )
}
export const sizeEditor: GridCellEditor<Order, string> = {
  component: SizeEditor,
}
```

Pass it as a column's `cellEditor`, or give it a name in `cellEditors` on the Grid. Set `placement: "popup"` when it needs more room than the cell.

## Check values

`validate` returns an error message, or nothing when the value is fine. It can be async.

```tsx
const quantity: DataGridColumnDef<Order> = {
  accessorKey: "quantity",
  header: "Quantity",
  dataType: "number",
  editable: true,
  validate: async (value, { rowId, signal }) => {
    if (Number(value) < 1) return "Enter at least 1"
    const response = await fetch(`/api/stock/${rowId}`, { signal })
    const { left } = (await response.json()) as { left: number }
    return Number(value) > left ? `Only ${left} left` : undefined
  },
}
```

An invalid cell shows its message, stays in the [Draft](../concepts.md#the-draft) and isn't saved.

## Edit a whole row at once

`editMode="row"` opens every editable cell of a row, with Save and Cancel buttons above the Grid. `validateRow` checks the row as a whole.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  editMode="row"
  validateRow={(order) =>
    order.discount > 0 && order.quantity < 10
      ? "Discounts start at 10 items"
      : undefined
  }
/>
```

## Undo and redo

Ctrl+Z undoes and Ctrl+Shift+Z or Ctrl+Y redoes (Cmd on a Mac). `undoRedo` adds buttons above the Grid.

The Grid remembers 100 steps. Change that with `editHistoryDepth`. `0` turns undo off.

## Save in batches

With `commitMode="batch"`, edits collect in the Draft. Changed cells get a mark, and Save and Discard buttons show above the Grid.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  editOwnership="uncontrolled"
  commitMode="batch"
  onSaveDraft={(changes) =>
    fetch("/api/orders", { method: "PATCH", body: JSON.stringify(changes) })
  }
/>
```

`onSaveDraft` can't report a failed save. If your server can refuse a change, save through a [Data Source](server-data.md#save-edits).
