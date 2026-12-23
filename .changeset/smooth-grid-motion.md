---
"@prt-ts/advance-data-grid": minor
---

Smooth motion: while a row or column (or Column Group, or Group Panel chip) is dragged, the others step aside live to show where it will land, from the pointer and the keyboard; drops settle in place and Escape glides everything back. The row drag preview now shows the whole row. Rows glide after filter, grouping and expand/collapse (sorted rows jump straight to their places), new rows fade in, Detail Rows fade open, and columns (headers and cells together) glide when moved, pinned, unpinned or auto-sized. Only rendered rows animate and nothing animates while scrolling. New `animate` option (default `true`) on `DataGrid` and `DataGridRoot`; `prefers-reduced-motion: reduce` turns motion off too.
