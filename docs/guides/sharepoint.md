# Use the Grid in SharePoint

The Fluent Grid works in SharePoint Framework (SPFx) web parts. This guide is tested with SPFx 1.24.2, which uses React 18. The default React web part needs no changes to its build settings.

A complete web part is in [samples/spfx](https://github.com/prt-ts/advance-data-grid/tree/main/samples/spfx).

## 1. Install

```sh
npm install @prt-ts/advance-data-grid @tanstack/react-table @fluentui/react-components @fluentui/react-icons
```

`@fluentui/react`, which new web parts already have, is Fluent UI v8. The Grid uses v9, which is `@fluentui/react-components`. A web part can use both.

## 2. Make a component

```tsx
import * as React from "react"
import {
  FluentProvider,
  webDarkTheme,
  webLightTheme,
} from "@fluentui/react-components"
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

export function Orders({ isDarkTheme }: { isDarkTheme: boolean }) {
  return (
    <FluentProvider theme={isDarkTheme ? webDarkTheme : webLightTheme}>
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        style={{ height: 480 }}
      />
    </FluentProvider>
  )
}
```

Import the Grid from `/fluent`. The main entry is the shadcn Grid, which needs Tailwind.

## 3. Render it from the web part

A page can hold several web parts. Give each React root its own `identifierPrefix`, so that no two Grids share element ids.

```ts
public render(): void {
  if (!this._root) {
    this._root = createRoot(this.domElement, {
      identifierPrefix: this.instanceId,
    })
  }
  this._root.render(
    React.createElement(Orders, { isDarkTheme: this._isDarkTheme })
  )
}
```

## Tests

The package has ES modules only, and the default SPFx Jest setup can't load those from `node_modules`. Mock the Grid in tests of the components around it:

```ts
jest.mock("@prt-ts/advance-data-grid/fluent", () => ({
  DataGrid: () => null,
}))
```

To run the real Grid in Jest, set it up to transform `@prt-ts/advance-data-grid` and its dependencies.
