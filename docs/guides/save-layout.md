# Save the layout

Users arrange a Grid once and expect to find it that way tomorrow.

`onLayoutChange` gives you the layout as plain JSON. `initialLayout` puts it back.

```tsx
import { DataGrid, type DataGridLayout } from "@prt-ts/advance-data-grid"
import { useState } from "react"

const key = "orders-layout"

function readLayout(): DataGridLayout | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as DataGridLayout
  } catch {
    return null
  }
}

export function Orders() {
  const [layout] = useState(readLayout)
  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      initialLayout={layout}
      onLayoutChange={(next) => localStorage.setItem(key, JSON.stringify(next))}
    />
  )
}
```

The layout holds column order, widths, visibility and pinning, plus sort, filters and grouping. Columns that no longer exist are skipped.

- `initialLayout` is read once, when the Grid is created. To load a layout later, call `grid.setLayout(layout)`.
- With server rendering there is no `localStorage` on the server. Render the Grid in the browser only, as the [saving layout example](../../apps/web/examples/saving-layout.tsx) does.
- To store it on your server, wait a moment after the last change. The callback runs often while a column is resized.
