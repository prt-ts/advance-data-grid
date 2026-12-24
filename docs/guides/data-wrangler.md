# Data Wrangler

The Data Wrangler is a workspace for cleaning messy data. Users see statistics for each column, pick an Operation, look at a Preview and apply it. Every Cleaning Step can be changed or removed later. The original rows are never changed.

```tsx
import { DataWrangler, parseCsv } from "@prt-ts/advance-data-grid/wrangler"

const parsed = parseCsv("product,price\nDesk,320\nLamp,\n")

export function CleanSales() {
  return (
    <DataWrangler
      aria-label="Sales"
      data={parsed.data}
      columns={parsed.columns}
      onStepsChange={(steps) =>
        localStorage.setItem("steps", JSON.stringify(steps))
      }
      style={{ height: 700 }}
    />
  )
}
```

For the Fluent UI version, import the same names from `@prt-ts/advance-data-grid/fluent/wrangler`.

Keep `data`, `columns` and `operations` stable between renders.

## Operations

- **Rows**: sort, filter, drop duplicates, drop rows with missing values
- **Columns**: drop, keep, rename, clone, change type
- **Values**: fill missing values, find and replace, round, scale
- **Text and dates**: split text, text length, extract part of a date
- **New data**: calculate a column, one-hot encode, group by and aggregate

## Run saved steps without the UI

```tsx
import {
  applyWranglerSteps,
  type WranglerStep,
} from "@prt-ts/advance-data-grid/wrangler"

const steps = JSON.parse(
  localStorage.getItem("steps") ?? "[]"
) as WranglerStep[]
const clean = applyWranglerSteps(orders, steps)
```

## Get pandas code

The workspace shows the steps as Python code to copy. From code, use `wranglerPandasCode`.

## Get the cleaned rows

`actions` adds your own controls to the toolbar and receives the wrangler:

```tsx
import {
  DataWrangler,
  wranglerRecords,
} from "@prt-ts/advance-data-grid/wrangler"

const example = (
  <DataWrangler
    aria-label="Sales"
    data={orders}
    actions={(wrangler) => (
      <button
        type="button"
        onClick={() => console.log(wranglerRecords(wrangler.table))}
      >
        Save
      </button>
    )}
  />
)
```
