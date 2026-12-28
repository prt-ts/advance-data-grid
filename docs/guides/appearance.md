# Appearance and language

## Colors

The Grid uses the standard shadcn/ui color variables. If your app has them, the Grid already matches. Otherwise change the ones from `theme.css`:

```css
:root {
  --primary: oklch(0.55 0.18 150);
  --ring: oklch(0.66 0.13 150);
}
```

| Variable                                            | Used for                                       |
| --------------------------------------------------- | ---------------------------------------------- |
| `--primary`                                         | Focus border, selection, buttons, ticked boxes |
| `--background`, `--foreground`                      | Cells and text                                 |
| `--muted`, `--muted-foreground`                     | Headers and quiet text                         |
| `--border`                                          | Lines                                          |
| `--chart-1` to `--chart-8`                          | Charts                                         |
| `--data-grid-stripe`                                | Striped rows or columns                        |
| `--data-grid-cell-flash`                            | A cell that just changed                       |
| `--data-grid-find-match`, `--data-grid-find-active` | Matches while finding                          |
| `--data-grid-dirty`                                 | The mark on a Dirty Cell                       |

The `--data-grid-…` colors come only from `theme.css`. If you skip that file, define them yourself.

## Dark mode

Put the class `dark` on `<html>` or any parent. The Grid follows it.

## Density

`density` sets row height and spacing: `"compact"`, `"normal"` (default) or `"comfortable"`.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  density="compact"
/>
```

## Borders and stripes

`bordered` puts a border around every cell, which helps in Grids made for editing. Without it there are lines between rows only. `striped` tints every other row or column. You can use both.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  bordered
  striped="rows"
/>
```

## Motion

`animate={false}` stops rows and columns from gliding. The Grid also stops them when the user's system asks for less motion.

## Language and formats

`locale` sets how numbers and dates look. `text` replaces the Grid's own words.

```tsx
<DataGrid
  aria-label="Bestellungen"
  data={orders}
  columns={columns}
  locale="de-DE"
  text={{
    noRows: "Keine Zeilen",
    selectRow: "Zeile auswählen",
    sortAscending: ({ column }) => `${column} aufsteigend`,
  }}
/>
```

Words you leave out stay English. All of them are in `defaultDataGridText`.

## Right to left

`direction="rtl"` mirrors the whole Grid, with pinned columns, arrow keys and scrolling.

## Let users change it themselves

The **Properties** panel lets each user set the Grid up their way. Add it to the side panel:

```tsx
const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    density="compact"
    sidePanel={{ panels: ["columns", "filters", "properties"] }}
  />
)
```

| Section             | What users can change                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Actions             | Expand or collapse all rows and column groups, fit columns, clear sorting, filters or grouping, reset columns or everything |
| Appearance          | Density, text size, stripes, cell borders, current row highlight, text wrapping, filling the width, animations              |
| Show                | Filter row, group panel, status bar, row numbers, grand total, pivot totals, keeping open groups in view                    |
| Rows and columns    | How many levels are open, pages, rows per page, frozen columns, what "select all" picks, moving by cell or by row           |
| Editing and copying | Cell or row editing, where Enter goes, what a header click does, editor icons, fill handle, copying with headers            |

- **Your props are the start.** What the user changes wins over them until they press **Reset properties**.
- **Only what applies is listed.** A Grid without editable columns has no editing settings, for example.
- **It is saved with the layout.** `onLayoutChange`, Saved Views and `rememberState` all include it. Rows per page and the open levels aren't part of a layout; only `rememberState` brings those back. See [Save the layout](save-layout.md).
- **Grids in Detail Rows follow what the user changes** in density, text size, stripes, borders, highlight, wrapping and animations. They don't take the outer Grid's props.
- **Fit columns to content** measures the columns on screen; the others keep their width.

### Choose the settings

`propertyItems` gets the built-in items and returns the ones to show. Remove some, reorder them, or add your own:

```tsx
const example = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    sidePanel={{ panels: ["properties"] }}
    propertyItems={(items) => [
      ...items.filter(({ id }) => id !== "editMode"),
      {
        kind: "action",
        id: "refresh",
        section: "Orders",
        label: "Refresh prices",
        onSelect: () => location.reload(),
      },
    ]}
  />
)
```

An item is an `action` (a button, with an `icon` if you give it one), a `switch` or a `choice` (a list). A `section` that isn't built in becomes its own heading.

From code, `grid.setProperties({ density: "compact" })` makes the same change, and `initialState={{ properties: { … } }}` starts with it.

## Number the rows, or mark the current one

`rowNumbers` adds a column that counts the rows shown, over all pages. `highlightRow` tints the row that has the focus. `fontSize` is `"small"`, `"medium"` or `"large"`, and `wrapText` wraps every column's text.
