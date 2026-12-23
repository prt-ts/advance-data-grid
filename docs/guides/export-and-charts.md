# Export and charts

## Download CSV

`csvExport` adds an export menu above the Grid. To set its options, pass an object:

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  csvExport={{ fileName: "orders.csv" }}
/>
```

## Download Excel files

Install `exceljs` first. It loads only when someone exports.

```tsx
import { downloadExcel } from "@prt-ts/advance-data-grid/excel"

const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    csvExport
    excelExport={downloadExcel}
  />
)
```

Numbers and dates stay numbers and dates in Excel, with formats that match the Grid.

## Export from your own button

Get the Grid with [`useDataGrid`](custom-layout.md), then:

```tsx
import { downloadCsv, exportToCsv } from "@prt-ts/advance-data-grid"
import { downloadExcel } from "@prt-ts/advance-data-grid/excel"

downloadCsv(grid, { rows: "selected", fileName: "picked.csv" })
await downloadExcel(grid, { rows: "all", sheetName: "Orders" })
const text = exportToCsv(grid, { columnIds: ["product", "price"] })
```

| Option            | Values                                                            |
| ----------------- | ----------------------------------------------------------------- |
| `rows`            | `"visible"` (after filters, the default), `"all"` or `"selected"` |
| `columns`         | `"visible"` (default) or `"all"`, with hidden ones                |
| `values` in CSV   | `"formatted"` (what the cell shows, the default) or `"raw"`       |
| `values` in Excel | `"typed"` (default) or `"formatted"`                              |

CSV text that starts with `=`, `+`, `-` or `@` gets a `'` in front, so a spreadsheet doesn't run it. Keep this on when users can type the data.

With a [Data Source](server-data.md), only loaded rows can be exported. Export everything on your server.

## Chart the selected cells

Install `recharts`, then pass the chart component. "Chart range" appears in the right-click menu.

```tsx
import { DataGridChart } from "@prt-ts/advance-data-grid/charts"

const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    chart={DataGridChart}
  />
)
```

The first text column names the points. Each number column is a series. Users switch between bar, line, area, pie and scatter.

The colors are the `--chart-1` to `--chart-8` [theme colors](appearance.md#colors).
