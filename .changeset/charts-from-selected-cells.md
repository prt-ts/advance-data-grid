---
"@prt-ts/advance-data-grid": minor
---

Charts from selected cells. The `/charts` entry (needs the optional peer `recharts`) adds `DataGridChart`, which charts the selected Cell Range as bar, line, area, pie or scatter: the first selected text column names the points, each selected number column becomes a series, and colours come from the shadcn chart tokens (`--chart-1` to `--chart-8`; `theme.css` ships eight colours that stay distinct with color blindness). Users switch the chart type from its buttons (`type` / `defaultType` / `onTypeChange`, `types`); tooltips show values as the Grid formats them; right-to-left grids mirror the axes. Pass `cellSelection` to keep charting a range after the selection moves, `categoryColumnId` to pick the naming column, and `maxPoints` (default 1000) to cap the rows. `getCellRangeChartData(grid, options)` gives the same category, series and points as data. Importing the main entry still doesn't load recharts.
