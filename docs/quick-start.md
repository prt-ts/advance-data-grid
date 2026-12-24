# Quick start

You end up with a Grid that sorts, filters, resizes and moves with the keyboard.

## 1. Install

You need React 18 or later and Tailwind CSS v4. TypeScript projects need version 5.8 or later. `moduleResolution` can be `bundler` or `node`.

```sh
npm install @prt-ts/advance-data-grid @tanstack/react-table
```

Two features need one more package each. Skip them until you use the feature.

```sh
npm install exceljs    # Excel export
npm install recharts   # charts
```

## 2. Add the styles

In your main CSS file:

```css
@import "tailwindcss";
@import "@prt-ts/advance-data-grid/theme.css";

@custom-variant dark (&:is(.dark *));

/* The path from this CSS file to node_modules. */
@source "../node_modules/@prt-ts/advance-data-grid/dist";
```

- `@source` lets Tailwind find the Grid's classes. **Without it the Grid has no styling.**
- Leave out `theme.css` if your app already has shadcn/ui colors. The Grid uses yours.

## 3. Show a Grid

```tsx
"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"

interface Order {
  id: string
  product: string
  quantity: number
  price: number
}

const orders: Order[] = [
  { id: "o1", product: "Desk", quantity: 2, price: 320 },
  { id: "o2", product: "Lamp", quantity: 5, price: 45.5 },
]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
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

Four things matter here:

- **A height.** The Grid scrolls inside itself, so it needs a `style` or `className` that sets one.
- **Stable `data` and `columns`.** Define them outside the component, or keep them in state or `useMemo`. A new array on every render makes the Grid start over each time.
- **`getRowId`.** It ties selection, edits and undo to the row, not to its position.
- **`aria-label`.** It names the Grid for screen readers.

## With Fluent UI

Apps that use Fluent UI v9 can use the Fluent Grid instead. It needs no Tailwind and no stylesheet, and follows your `FluentProvider` theme.

```sh
npm install @prt-ts/advance-data-grid @tanstack/react-table @fluentui/react-components @fluentui/react-icons
```

```tsx
"use client"

import { FluentProvider, webLightTheme } from "@fluentui/react-components"
import {
  DataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/fluent"

interface Order {
  id: string
  product: string
}

const orders: Order[] = [{ id: "o1", product: "Desk" }]

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
]

export function Orders() {
  return (
    <FluentProvider theme={webLightTheme}>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 400 }}
      />
    </FluentProvider>
  )
}
```

It has the same features, props and building blocks as the shadcn Grid, except charts, which need the shadcn one. The Data Wrangler is at `@prt-ts/advance-data-grid/fluent/wrangler`.

Don't give `FluentProvider` a `className` that sets a height: Fluent copies the class to every popup's container, which then covers the page. Put the class on an element inside it.

For SharePoint web parts, see [Use the Grid in SharePoint](guides/sharepoint.md).

`"use client"` is for Next.js and other frameworks with server components.

## 4. Turn on more

Each feature is a prop:

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  getRowId={(order) => order.id}
  style={{ height: 600 }}
  quickSearch
  advancedFilter
  groupPanel
  sidePanel
  statusBar
  csvExport
  enableRowSelection
  enablePagination
/>
```

## Next

- [Concepts](concepts.md) explains how state, rows and edits work.
- [Editing](guides/editing.md) lets users change values.
- [Load rows from a server](guides/server-data.md) is for data too big for the browser.

## Something looks wrong

| What you see                      | Fix                                                         |
| --------------------------------- | ----------------------------------------------------------- |
| No borders, colors or spacing     | Check the `@source` path: it is relative to the CSS file    |
| No rows, or only a header         | Give the Grid a height                                      |
| The page is slow or never settles | Keep `data` and `columns` stable between renders            |
| Edits don't stay                  | [Apply them to your rows](guides/editing.md#keep-the-edits) |
