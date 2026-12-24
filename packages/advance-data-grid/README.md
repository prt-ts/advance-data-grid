# @prt-ts/advance-data-grid

Enterprise data grid for React, built on TanStack Table and shadcn/ui, with a Fluent UI version in preview.

- Fast with 100,000+ rows, in the browser or loaded from your server
- Sort, filter, search, group, pivot and page
- Edit cells and rows with validation, undo and batch saving
- Copy and paste with Excel, a fill handle and formulas
- CSV and Excel export, and charts
- Full keyboard use, screen reader support, dark mode and right to left

## Install

You need React 18 or later and Tailwind CSS v4.

```sh
npm install @prt-ts/advance-data-grid @tanstack/react-table
```

In your main CSS file:

```css
@import "tailwindcss";
@import "@prt-ts/advance-data-grid/theme.css"; /* skip if you have shadcn/ui colors */
@source "../node_modules/@prt-ts/advance-data-grid/dist";
```

## Use

```tsx
import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"

interface Order {
  id: string
  product: string
  price: number
}

const orders: Order[] = [
  { id: "o1", product: "Desk", price: 320 },
  { id: "o2", product: "Lamp", price: 45.5 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "price", header: "Price", dataType: "currency" },
]

export function Orders() {
  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      style={{ height: 400 }}
    />
  )
}
```

## Fluent UI (preview)

Apps that use Fluent UI v9 can use the Fluent Grid instead. It needs no Tailwind and no stylesheet, and follows your `FluentProvider` theme.

```sh
npm install @prt-ts/advance-data-grid @tanstack/react-table @fluentui/react-components @fluentui/react-icons
```

Then import `DataGrid` from `@prt-ts/advance-data-grid/fluent`. Not every feature is there yet; the [quick start](https://github.com/prt-ts/advance-data-grid/blob/main/docs/quick-start.md) lists what is missing.

## Documentation

- [Quick start](https://github.com/prt-ts/advance-data-grid/blob/main/docs/quick-start.md)
- [All guides and reference](https://github.com/prt-ts/advance-data-grid/tree/main/docs)
