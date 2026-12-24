---
"@prt-ts/advance-data-grid": minor
---

Bring users back to where they were: set `rememberState="orders"`, and when they leave the page and return in the same browser tab, their filters, search, sort, layout, page, open groups, scroll position and focused cell come back. The state is kept in the browser's IndexedDB, used once and dropped after 30 minutes. With `when: "marked"`, only visits you mark with `grid.markReturn()` are restored, such as after an Edit button. `clearRememberedState()` forgets it, for example at sign-out.
