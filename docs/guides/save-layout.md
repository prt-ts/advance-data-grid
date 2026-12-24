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

## Let users keep several views

A Saved View is a layout with a name. Users save, switch, reorder, rename and delete views in the **Views** panel, and star the one the Grid opens with.

Give the Grid two functions and show the side panel:

```tsx
import { DataGrid, type DataGridViews } from "@prt-ts/advance-data-grid"

async function getViews(): Promise<DataGridViews | null> {
  const response = await fetch("/api/views/orders")
  if (!response.ok) throw new Error("Couldn't load the views")
  return response.json()
}

async function setViews(views: DataGridViews) {
  const response = await fetch("/api/views/orders", {
    method: "PUT",
    body: JSON.stringify(views),
  })
  if (!response.ok) throw new Error("Couldn't save the views")
}

const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    getViews={getViews}
    setViews={setViews}
    sidePanel
  />
)
```

- **Opening:** the Grid shows a skeleton of its original layout until `getViews` finishes, then opens with the default view.
- **Slow views:** after 5 seconds the Grid stops waiting and opens with its original layout. Set `viewsTimeout` to change that. Views that arrive later are listed in the panel, not applied.
- **Rows load meanwhile:** a Data Source is asked for rows at once. It is asked again only if the view changes the sort, filters or grouping.
- **If `getViews` fails:** the Grid opens with its original layout, and the panel offers a retry. Users can't save until it works, so stored views are never overwritten.
- **Saving:** `setViews` gets all the views, as plain JSON, after each change. If it fails, the panel offers a retry.
- **Without `setViews`:** users can switch between your views but not change them. A view may hold only part of a layout, such as a sort; the rest stays as in the original.

See the [saved views example](../../apps/web/examples/saved-views.tsx), which keeps them in IndexedDB.

From code, use `grid.saveView(name)`, `grid.applyView(id)` and the other [Grid methods](../reference/grid-methods.md). With [your own layout](custom-layout.md), the body shows the skeleton while `grid.getIsWaitingForViews()` is true.
