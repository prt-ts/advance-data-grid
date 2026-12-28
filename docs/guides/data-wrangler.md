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

Rows from JSON can hold objects and lists. A cell shows a short summary, such as `{3 fields}` or `[2 items]`. A click, or Enter on the cell, opens it in the same workspace: a list has one row per item, an object one row per field. Users open cells inside it to go deeper.

Each level has its own search, filters, summary, column analysis, Raw JSON and exports. In the bar above the Grid:

- The breadcrumb leads back to any level. Escape goes back one level, to the cell it was opened from.
- **Previous row** and **Next row** open the same column of the nearest rows that have something to open, among those shown.
- **Open as new sheet** makes a Sheet of it, which can be cleaned.

An opened level is for viewing only. The level you come back to keeps its search, filters and selection.

Two Operations bring the content into the table itself. **Expand object into columns** adds a column per field, such as `customer.city`. **Turn list into rows** repeats a row for each item of its list.

Without a step that changes them, objects and lists come back as objects and lists. Filtering, sorting and finding duplicates read them as their JSON text, which CSV and Excel exports write too.

## Choose what is shown

Users show and hide the parts in the **View** menu. You choose how they start:

- `defaultPanelOpen`: the data summary, suggestions, Operations and Cleaning Steps; on by default
- `defaultAnalysisOpen`: the analysis that opens when a user clicks a column; on by default
- `defaultChartsOpen`: a small chart in every column header; off by default
- `defaultCodeOpen`: the pandas code; off by default

Search and filters only hide rows. To remove rows, use the filter Operation.

## Choose how the data looks

```tsx
import { DataWrangler } from "@prt-ts/advance-data-grid/wrangler"

const colors: Record<string, string> = { late: "#fde68a", paid: "#bbf7d0" }

// outside the component: a new function draws every row again
const cellStyle = (value: unknown, column: string) =>
  column === "status" ? { backgroundColor: colors[String(value)] } : undefined

const example = (
  <DataWrangler
    aria-label="Orders"
    data={orders}
    frozenColumns={2}
    groupBy="status"
    cellStyle={cellStyle}
  />
)
```

- `frozenColumns`: how many of the first columns stay in view when the Grid scrolls sideways
- `groupBy`: a column whose equal values share a group row, which users can close
- `cellStyle`: a style for a cell by its value
- `loading`: shows placeholder rows and hides the tools while your data loads
- `emptyState`: replaces the message shown when there are no columns

They only change how the data looks, not the data or the exports.

## Only let users look

Set `readOnly` to leave out Operations, suggestions, Cleaning Steps, editing and the pandas code. Search, filters, the data summary, the analysis, Raw JSON, opening objects and lists, and exports stay. Steps you pass still run.

## Show Raw JSON in the Monaco editor

Raw JSON is plain text with the first 500 rows. With the Monaco editor it has colors, folding and find, and shows the first 10,000 rows. Install the optional `@monaco-editor/react` package, and pass `MonacoJsonView`:

```tsx
import { MonacoJsonView } from "@prt-ts/advance-data-grid/monaco"
import { DataWrangler } from "@prt-ts/advance-data-grid/wrangler"

const example = (
  <DataWrangler aria-label="Orders" data={orders} jsonView={MonacoJsonView} />
)
```

The editor loads when someone opens Raw JSON, and follows a light or dark background. Until it is there, or when it can't load, users see the plain text.

By default, `@monaco-editor/react` downloads the editor from a public CDN, jsDelivr. Your data is not sent there. If your content security policy blocks it, or your app works offline, copy the `min/vs` folder of the `monaco-editor` package to your own server and point to it once, before the first render:

```tsx
import { loader } from "@monaco-editor/react"

loader.config({ paths: { vs: "/monaco/vs" } })
```

To use another viewer, pass your own component as `jsonView`. It gets the JSON as `value` and a name for assistive technology as `label`.

## Edit cells

Users double-click a cell, or type in it, to change its value. They can also paste, fill and press Delete to clear cells. Each change is a Cleaning Step, so it can be undone, viewed and removed, and the original rows stay as they are. One paste or fill is one step. Ctrl+Z undoes the last step and Ctrl+Shift+Z or Ctrl+Y brings it back (Cmd on a Mac), like the buttons in the toolbar. The step finds its cells by row, so it still works when an earlier step sorts or removes rows.

Cells can only be changed in the latest data, not in a Preview or an earlier step, and not after a step has failed. A text column can mix types. A cell that held a number, true or false, or a date keeps that type when the new value reads as one, and becomes text otherwise. A cell that held text, or nothing, takes text, so "007" stays "007".

Pass `enableCellEditing={false}` to turn editing off. If you replace `operations`, keep the `editCells` Operation, or cells can't be edited.

## Work with a selection

Users check rows, click column headers or drag over cells. A bar over the Grid then offers to remove the rows or columns, which adds a Cleaning Step, or to copy the selection to a new Sheet. Transposing swaps its rows and columns, up to 1,000 rows.

A right-click, or Shift+F10, offers the same for the selection, or for the row and column of the cell, along with the column's Operations.

The Delete key removes whole columns that are selected. It removes checked rows while focus is on a checkbox or a row number. Anywhere else, it clears the cells.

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
import { useState } from "react"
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
  const [saving, setSaving] = useState(false)
  return (
    <DataWrangler
      aria-label="Workbook"
      sheets={sheets}
      // a step added while saving would be lost with the Sheet
      readOnly={saving}
      actions={(wrangler) => {
        const id = wrangler.activeSheetId
        const sheet = wrangler.sheets.find((item) => item.id === id)!
        return (
          <button
            type="button"
            disabled={saving || sheet.failed}
            onClick={async () => {
              setSaving(true)
              try {
                await save(sheet.name, wranglerCsv(wrangler.table))
                wrangler.removeSheet(id)
              } finally {
                setSaving(false)
              }
            }}
          >
            Save as file
          </button>
        )
      }}
    />
  )
}
```

Removing a Sheet also removes its Cleaning Steps, so keep the user from adding more while you save it, as `readOnly` does here.

A Sheet's `id` is its name unless you give one. With `data` instead of `sheets`, the id is `"data"`. A removed Sheet stays hidden even if `sheets` still holds it. To bring it back, take it out of `sheets` and add it again.

## Save sheets

Every tab shows its Sheet's row count, and a dot when its Cleaning Steps are not the ones it started with. After you save a Sheet, call `wrangler.markSaved(id)` to clear the dot. A step the user adds while you are saving still counts as unsaved. In code, read `rowCount` and `changed` from `wrangler.sheets`.

When a Cleaning Step can't run, that step and the ones after it are missing from the Sheet's data, and `failed` is true. Check it before you save, so you don't store half-cleaned rows.

`sheetMenuItems` adds your own actions for a Sheet. They open from a button beside the tabs, and with a right-click on a tab.

```tsx
import {
  DataWrangler,
  wranglerRecords,
  type WranglerRecord,
  type WranglerSheet,
} from "@prt-ts/advance-data-grid/wrangler"

export function SaveSheets({
  sheets,
  save,
}: {
  sheets: WranglerSheet[]
  save: (name: string, rows: WranglerRecord[]) => Promise<void>
}) {
  return (
    <DataWrangler
      aria-label="Workbook"
      sheets={sheets}
      sheetMenuItems={(sheet, wrangler) => [
        {
          id: "save",
          label: "Save sheet",
          disabled: !sheet.changed || sheet.failed,
          onSelect: async () => {
            const { table } = wrangler
              .getSheetTables()
              .find(({ id }) => id === sheet.id)!
            await save(sheet.name, wranglerRecords(table))
            wrangler.markSaved(sheet.id)
          },
        },
      ]}
    />
  )
}
```

## Operations

- **Rows**: sort, filter, remove selected rows, drop duplicates, drop rows with missing values
- **Columns**: drop, keep, rename, clone, change type, use a row as headers, combine into one
- **Objects and lists**: expand an object into columns, turn a list into rows
- **Values**: fill missing values, find and replace, round, scale
- **Text and dates**: split text, text length, extract part of a date
- **New data**: calculate a column, one-hot encode, group by and aggregate

Under **Cleaning steps**, a step can be changed or removed, and **Remove all** goes back to the original data. Undo brings the steps back. From code, use `wrangler.clearSteps()`.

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
