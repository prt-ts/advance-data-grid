---
"@prt-ts/advance-data-grid": minor
---

Add sparklines: `Sparkline` and `sparklineCell({ type: "line" | "bar" | "area" })` draw a cell's array of numbers as a small SVG trend chart, and the `sparkline` data type gives each one a text summary (also `summarizeSparkline` in `/headless`). Sparkline columns are not sortable unless the column sets `enableSorting: true`; a data type definition can set its own `enableSorting` default.
