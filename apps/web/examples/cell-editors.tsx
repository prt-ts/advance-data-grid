"use client"

import {
  applyEditTransactionToRows,
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
  type GridCellEditor,
  type GridCellEditorProps,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"

interface Item {
  id: string
  name: string
  price: number
  discount: number
  inStock: boolean
  featured: boolean
  rating: number
  colour: string
  size: string
}

const names = ["Lamp", "Chair", "Desk", "Shelf", "Rug", "Clock", "Vase"]
const colours = ["#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed"]
const sizes = ["S", "M", "L", "XL"]

const makeItems = (count: number): Item[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    name: `${names[index % names.length]} ${index + 1}`,
    price: 20 + ((index * 37) % 400) + 0.99,
    discount: ((index * 7) % 30) / 100,
    inStock: index % 3 !== 0,
    featured: index % 5 === 0,
    rating: index % 6,
    colour: colours[index % colours.length]!,
    size: sizes[index % sizes.length]!,
  }))

// A custom Cell Editor: same props as the built-in ones.
function SizeEditor({
  value,
  label,
  onValueChange,
}: GridCellEditorProps<Item, string>) {
  return (
    <select
      aria-label={label}
      defaultValue={value}
      onChange={(event) => onValueChange(event.target.value)}
      className="h-full w-full bg-transparent outline-none"
    >
      {sizes.map((size) => (
        <option key={size}>{size}</option>
      ))}
    </select>
  )
}

const sizeEditor: GridCellEditor<Item, string> = { component: SizeEditor }

const columns: DataGridColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name", size: 130, editable: true },
  {
    accessorKey: "price",
    header: "Price",
    dataType: "currency",
    size: 110,
    editable: true,
  },
  {
    accessorKey: "discount",
    header: "Discount",
    dataType: "percent",
    size: 100,
    editable: true,
  },
  {
    accessorKey: "inStock",
    header: "In stock",
    dataType: "boolean",
    size: 90,
    editable: true,
  },
  {
    accessorKey: "featured",
    header: "Featured",
    dataType: "boolean",
    cellEditor: "switch",
    size: 90,
    editable: true,
  },
  {
    accessorKey: "rating",
    header: "Rating",
    dataType: "number",
    cellEditor: "rating",
    size: 120,
    editable: true,
    cell: ({ getValue }) => {
      const rating = Number(getValue() ?? 0)
      return (
        <span>
          <span aria-hidden className="text-primary">
            {"★".repeat(rating)}
            <span className="text-muted-foreground">
              {"☆".repeat(5 - rating)}
            </span>
          </span>
          <span className="sr-only">{rating} of 5</span>
        </span>
      )
    },
  },
  {
    accessorKey: "colour",
    header: "Colour",
    cellEditor: "colour",
    size: 130,
    editable: true,
    cell: ({ getValue }) => (
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className="size-4 rounded-sm border border-border"
          style={{ background: getValue<string>() }}
        />
        {getValue<string>()}
      </span>
    ),
  },
  {
    accessorKey: "size",
    header: "Size",
    cellEditor: "size",
    size: 90,
    editable: true,
  },
]

const describe = (transaction: EditTransaction) =>
  transaction.changes
    .map(
      (change) =>
        `${change.rowId} ${change.columnId}: ${String(change.oldValue)} → ${String(change.newValue)}`
    )
    .join(", ")

const customEditorCode = `function SizeEditor({ value, label, onValueChange }: GridCellEditorProps<Item, string>) {
  return (
    <select aria-label={label} defaultValue={value}
      onChange={(event) => onValueChange(event.target.value)}>
      …
    </select>
  )
}

<DataGrid
  cellEditors={{ size: { component: SizeEditor } }}
  columns={[{ accessorKey: "size", cellEditor: "size", editable: true }, …]}
/>`

export function CellEditorsExample() {
  const [rows, setRows] = useState(() => makeItems(500))
  const [log, setLog] = useState<EditTransaction[]>([])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DataGrid
        aria-label="Items"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        cellEditors={{ size: sizeEditor }}
        onEditTransaction={(transaction) => {
          setLog((old) => [transaction, ...old].slice(0, 3))
          setRows((old) =>
            applyEditTransactionToRows(old, transaction, (row) => row.id)
          )
        }}
        className="min-h-80 flex-1"
      />
      <div className="text-sm">
        <h2 className="font-medium">Edit Transactions received</h2>
        <ol aria-live="polite" className="text-muted-foreground">
          {log.length === 0 ? (
            <li>none yet</li>
          ) : (
            log.map((transaction, index) => (
              <li key={log.length - index}>
                {transaction.source}: {describe(transaction)}
              </li>
            ))
          )}
        </ol>
      </div>
      <div className="grid gap-2 text-sm text-muted-foreground">
        <p>
          Price and Discount read and show numbers in your locale (type
          &quot;12.5&quot; for 12.5%). Space toggles In stock and Featured
          without opening an editor. On Rating, press Enter then use the arrow
          keys, Home/End or a digit; on Colour, type a hex colour or use the
          swatch.
        </p>
        <p>
          Size uses a custom Cell Editor registered by name through{" "}
          <code>cellEditors</code>; a column names it with{" "}
          <code>cellEditor: &quot;size&quot;</code>. Registering a built-in name
          (<code>text</code>, <code>number</code>, <code>currency</code>,{" "}
          <code>percent</code>, <code>checkbox</code>, <code>switch</code>,{" "}
          <code>rating</code>, <code>colour</code>) replaces that editor
          everywhere.
        </p>
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs text-foreground">
          <code>{customEditorCode}</code>
        </pre>
      </div>
    </div>
  )
}
