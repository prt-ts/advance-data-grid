---
"@prt-ts/advance-data-grid": minor
---

Cell flash: set `enableCellFlash` (and optionally `cellFlashDuration`, default 500 ms) on a column to briefly highlight its cells when new rows change their value. The colour comes from the `--data-grid-cell-flash` theme variable; under reduced motion the highlight holds without fading. Headless: `cellFlashFeature`, `useCellFlash`, `column.getCanFlash()`, `column.getFlashDuration()`.
