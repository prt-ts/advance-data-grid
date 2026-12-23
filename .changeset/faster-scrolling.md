---
"@prt-ts/advance-data-grid": patch
---

Scrolling large grids does much less work per frame: row positions are no longer recalculated for every row on each scroll, scrolling sideways redraws only the cells that change, and cells no longer check the whole row model for selections and find matches when there are none.
