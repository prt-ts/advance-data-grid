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

### Use another library

`exceljs` is optional. `getExcelSheet` returns the Grid as plain data, and any library that writes .xlsx files can take it from there. This example uses [`write-excel-file`](https://www.npmjs.com/package/write-excel-file):

```tsx
import {
  getExcelSheet,
  type DataGridExcelExport,
} from "@prt-ts/advance-data-grid"
import type { Row } from "write-excel-file/browser"

const writeExcel: DataGridExcelExport<Order> = async (grid, { rows }) => {
  const sheet = getExcelSheet(grid, { rows })
  const data = sheet.rows
    // this library can't write collapsible groups
    .filter((row) => !row.hidden)
    .map(({ kind, cells }) =>
      cells.map(({ value, format }, index) =>
        value === null
          ? null
          : {
              value,
              format,
              align: sheet.columns[index]?.align,
              fontWeight: kind === "data" ? undefined : "bold",
            }
      )
    ) as Row[]
  for (const { row, column, rowSpan, columnSpan } of sheet.merges) {
    data[row]![column] = Object.assign(data[row]![column] ?? {}, {
      rowSpan,
      columnSpan,
    })
  }

  const { default: writeExcelFile } = await import("write-excel-file/browser")
  await writeExcelFile(data, {
    sheet: sheet.name,
    columns: sheet.columns,
    stickyRowsCount: sheet.frozen.rows,
    stickyColumnsCount: sheet.frozen.columns,
  }).toFile("orders.xlsx")
}

const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    excelExport={writeExcel}
  />
)
```

| Field            | What it holds                                                                                |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `rows`           | Header rows, Group Rows and data rows, told apart by `kind`. Each has a `level` and `hidden` |
| `cells`          | A `value` and the Excel number `format`. Dates hold the time the Grid shows, as UTC          |
| `columns`        | `id`, `width` in characters, `align` and `wrap`                                              |
| `merges`         | Header cells to show as one. The top left cell holds the label, and indexes start at 0       |
| `frozen`         | How many rows and columns stay in view                                                       |
| `headerRowCount` | How many of the `rows` are headers                                                           |

If your library can write collapsible groups, keep the `hidden` rows and pass on each row's `level`.

`npm audit` reports `unzipper` and `uuid`, which `exceljs` 4.4.0 depends on. The Grid doesn't use the code they are reported for. To clear the report, use another library, or keep `exceljs` and add this to your app's `package.json`:

```json
{
  "overrides": {
    "exceljs": { "unzipper": "^0.12.5", "uuid": "^11.1.1" }
  }
}
```

With npm, run `npm update unzipper uuid` afterwards. In Next.js, also add `serverExternalPackages: ["exceljs"]` to the config, because the newer `unzipper` has an optional import that Next.js can't bundle.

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
