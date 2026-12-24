# Advance Data Grid documentation

`@prt-ts/advance-data-grid` is a data grid for React. It gives a spreadsheet-like way to view, edit, group and analyse tabular data. It is built on TanStack Table v9 and shadcn/ui.

## Start here

1. [Quick start](quick-start.md): install the package and show your first Grid.
2. [Concepts](concepts.md): the ideas behind the Grid, in the order to learn them.

## Guides

| Guide                                                        | What you can do with it                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| [Columns](guides/columns.md)                                 | Format, size, pin, reorder, hide, group and merge columns        |
| [Rows](guides/rows.md)                                       | Page, pin, drag and expand rows, set row heights, show Tree Data |
| [Sorting and filtering](guides/sorting-and-filtering.md)     | Sort, filter by condition or value, search, find                 |
| [Grouping and pivoting](guides/grouping-and-pivoting.md)     | Group rows, add totals, build a pivot                            |
| [Selection and clipboard](guides/selection-and-clipboard.md) | Select rows, cells and columns, copy, paste and fill             |
| [Editing](guides/editing.md)                                 | Edit cells and rows, validate, undo, save in batches             |
| [Formulas](guides/formulas.md)                               | Let users type `=SUM(D1:D6)`                                     |
| [Export and charts](guides/export-and-charts.md)             | Download CSV and Excel files, chart a Cell Range                 |
| [Load rows from a server](guides/server-data.md)             | Sort, filter, group and save on your server                      |
| [Appearance and language](guides/appearance.md)              | Colors, dark mode, density, translation, right to left           |
| [Save the layout](guides/save-layout.md)                     | Remember widths, order, sort and filters                         |
| [Build your own layout](guides/custom-layout.md)             | Use the building blocks, or the logic without the UI             |
| [Data Wrangler](guides/data-wrangler.md)                     | Clean messy data step by step                                    |
| [SharePoint](guides/sharepoint.md)                           | Use the Fluent Grid in an SPFx web part                          |
| [Keyboard shortcuts](guides/keyboard.md)                     | Every key the Grid understands                                   |

## Reference

- [Grid props](reference/grid-props.md): everything `<DataGrid>` accepts
- [Column options](reference/column-options.md): everything a column accepts
- [Grid methods](reference/grid-methods.md): what you can call on a Grid from code
- [Exports](reference/exports.md): every component, function and type in the package

## More

- [Glossary](../GLOSSARY.md): the exact meaning of terms such as Cell Range and Draft
- [Design decisions](adr/)
- Working examples of every feature: [`apps/web/examples`](../apps/web/examples). Run them with `npm install` and `npm run dev`.
