---
"@prt-ts/advance-data-grid": minor
---

Find: Ctrl/Cmd+F in the Grid opens a find bar (`DataGridFind`, the Root's `find` slot) instead of the browser's find. Matching cells are highlighted, including rows and columns that are scrolled out of view; Enter / Shift+Enter (or the buttons) make the next or previous match the Focused Cell and scroll to it, and the match count is announced. State `find: { open, query }` is controllable with `onFindChange`; `enableFind: false` turns it off. Headless APIs: `openFind`, `closeFind`, `setFindQuery`, `getFindMatches`, `getFindMatchIndex`, `findNext`, `findPrevious`, `cell.getFindMatch()`.
