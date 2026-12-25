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
