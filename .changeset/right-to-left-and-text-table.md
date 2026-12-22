---
"@prt-ts/advance-data-grid": minor
---

Right-to-left Grids and translatable text. `direction: "rtl"` mirrors the layout, the pinned areas, horizontal scrolling and column resizing (`grid.getDirection()` reports it). All built-in text (Yes/No, the sort order description, sparkline summaries, column move announcements and instructions, Tree Data expand/collapse buttons, sort change announcements, row selection checkbox names, loading and empty state messages, the CSV export menu) comes from a text table: pass `text` with any keys of `defaultDataGridText` to translate them; read the merged table with `grid.getText()`. `Sparkline` takes `text` too.
