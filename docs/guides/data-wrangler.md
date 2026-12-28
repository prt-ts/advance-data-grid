# Data Wrangler

The Data Wrangler is a workspace for cleaning messy data. Users see a summary of the data and suggestions for fixing it, pick an Operation, look at a Preview and apply it. Every Cleaning Step can be changed or removed later. The original rows are never changed.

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

Keep `data`, `columns`, `sheets` and `operations` stable between renders.

## Column types

Every column has one type: text, number, boolean or date. It sets the header, the filters, the statistics and the Operations on offer. Without any Cleaning Step, `wranglerRecords` gives back each value with the type it was loaded with. Every kind of Missing Value (`undefined`, `null`, `NaN`, an invalid date) comes back as `null`.

A column that mixes types, such as `1` and `"1"`, is a text column, and its values keep their own types:

- A Cleaning Step changes only the columns it names.
- Filtering, finding and text Operations read each value as its text. A value they don't change keeps its type.
- Sorting puts numbers first, then dates, then text.
- **Change type** converts the whole column, to text as well.
- CSV, JSON and Excel exports write numbers as numbers.

When you pass `columns`, a `number`, `boolean` or `date` type reads the values as that type, and those that don't fit become missing. A `text` type converts nothing.

## Objects and lists

Rows from JSON can hold objects and lists. A cell shows a short summary, such as `{3 fields}` or `[2 items]`. A click, or Enter on the cell, opens it as a table: a list has one row per item, an object one row per field. Open cells inside it to go deeper. The breadcrumb above the table leads back to any level.

What is opened is for viewing only, with no Cleaning Steps. The level you come back to keeps its search, filters and selection.

Without a step that changes them, objects and lists come back as objects and lists. Filtering, sorting and finding duplicates read them as their JSON text, which CSV and Excel exports write too.

## Choose what is shown

Users show and hide the parts in the **View** menu. You choose how they start:

- `defaultPanelOpen`: the data summary, suggestions, Operations and Cleaning Steps; on by default
- `defaultAnalysisOpen`: the analysis that opens when a user clicks a column; on by default
- `defaultChartsOpen`: a small chart in every column header; off by default
- `defaultCodeOpen`: the pandas code; off by default

Search and filters only hide rows. To remove rows, use the filter Operation.

## Edit cells

Users double-click a cell, or type in it, to change its value. They can also paste, fill and press Delete to clear cells. Each change is a Cleaning Step, so it can be undone, viewed and removed, and the original rows stay as they are. One paste or fill is one step. Ctrl+Z undoes the last step and Ctrl+Shift+Z or Ctrl+Y brings it back (Cmd on a Mac), like the buttons in the toolbar. The step finds its cells by row, so it still works when an earlier step sorts or removes rows.

Cells can only be changed in the latest data, not in a Preview or an earlier step, and not after a step has failed. A text column can mix types. A cell that held a number, true or false, or a date keeps that type when the new value reads as one, and becomes text otherwise. A cell that held text, or nothing, takes text, so "007" stays "007".

Pass `enableCellEditing={false}` to turn editing off. If you replace `operations`, keep the `editCells` Operation, or cells can't be edited.

## Work with a selection

Users check rows, click column headers or drag over cells. They can then remove the rows or columns, which adds a Cleaning Step, or copy the selection to a new Sheet. Transposing swaps its rows and columns, up to 1,000 rows.

## Open several sheets

Pass `sheets` instead of `data`. Each Sheet has its own Cleaning Steps. `parseExcel` reads an `.xlsx` file, and `downloadWranglerExcel` adds an Excel export of every Sheet. Both need the optional `exceljs` package.

```tsx
import {
  downloadWranglerExcel,
  parseExcel,
} from "@prt-ts/advance-data-grid/excel"
import {
  DataWrangler,
  type WranglerSheet,
} from "@prt-ts/advance-data-grid/wrangler"
import { useState } from "react"

export function OpenWorkbook() {
  const [file, setFile] = useState<{ id: number; sheets: WranglerSheet[] }>()
  return (
    <>
      <input
        type="file"
        accept=".xlsx"
        aria-label="Excel file"
        onChange={async (event) => {
          const chosen = event.target.files?.[0]
          if (!chosen) return
          const sheets = await parseExcel(chosen)
          setFile((old) => ({ id: (old?.id ?? 0) + 1, sheets }))
        }}
      />
      {file && (
        <DataWrangler
          // a new key starts another file without the old steps
          key={file.id}
          aria-label="Workbook"
          sheets={file.sheets}
          excel={downloadWranglerExcel}
          onStepsChange={(steps, sheetId) => console.log(sheetId, steps)}
          style={{ height: 700 }}
        />
      )}
    </>
  )
}
```

The Data Wrangler starts on the first Sheet. To start on another, for example from a link, pass its name as `defaultSheet`. A name that no Sheet has opens the first one, and users can switch Sheets as usual. It is read once, so pass `sheets` on the first render, and change the `key` to apply a new name.

```tsx
import {
  DataWrangler,
  type WranglerSheet,
} from "@prt-ts/advance-data-grid/wrangler"

const sheets: WranglerSheet[] = [
  { name: "Orders", data: [{ total: 320 }] },
  { name: "Customers", data: [{ city: "Oslo" }] },
]

const example = (
  <DataWrangler aria-label="Sales" sheets={sheets} defaultSheet="Customers" />
)
```

`onSheetsChange` runs when a Sheet is added or removed, and gives the Sheets that are left, each with its Cleaning Steps by then. You can keep them in state and pass them back as `sheets`. `onStepsChange` reports later steps. `wrangler.getSheetTables()` gives every Sheet's cleaned data.

## Remove sheets

Users can remove the Sheets they added. Set `removableSheets` to let them remove the original ones too. The last Sheet can't be removed.

Your code can remove any Sheet but the last, with or without `removableSheets`, for example after saving it:

```tsx
import {
  DataWrangler,
  wranglerCsv,
  type WranglerSheet,
} from "@prt-ts/advance-data-grid/wrangler"

export function SaveEachSheet({
  sheets,
  save,
}: {
  sheets: WranglerSheet[]
  save: (name: string, csv: string) => Promise<void>
}) {
  return (
    <DataWrangler
      aria-label="Workbook"
      sheets={sheets}
      actions={(wrangler) => (
        <button
          type="button"
          onClick={async () => {
            const id = wrangler.activeSheetId
            const { name } = wrangler.sheets.find((sheet) => sheet.id === id)!
            await save(name, wranglerCsv(wrangler.table))
            wrangler.removeSheet(id)
          }}
        >
          Save as file
        </button>
      )}
    />
  )
}
```

A Sheet's `id` is its name unless you give one. With `data` instead of `sheets`, the id is `"data"`. A removed Sheet stays hidden even if `sheets` still holds it. To bring it back, take it out of `sheets` and add it again.

## Operations

- **Rows**: sort, filter, remove selected rows, drop duplicates, drop rows with missing values
- **Columns**: drop, keep, rename, clone, change type, use a row as headers
- **Values**: fill missing values, find and replace, round, scale
- **Text and dates**: split text, text length, extract part of a date
- **New data**: calculate a column, one-hot encode, group by and aggregate

## Use a row as headers

Files often have title rows above the real header, so their columns get placeholder names. **Use a row as headers** takes a row, the first by default, as the column names, and removes it and the rows above it. Rows are counted from 1, as the row numbers in the Grid show them at that step.

- A blank cell keeps the column's old name.
- A repeated name gets a number, such as `price.1`, so no column is lost.
- Column types stay as they are. Use **Change column type**, or the suggestions, to read the remaining text as numbers or dates.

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

The **View** menu shows the steps as Python code to copy. From code, use `wranglerPandasCode`.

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
