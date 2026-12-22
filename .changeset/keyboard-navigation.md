---
"@prt-ts/advance-data-grid": minor
---

Excel-style keyboard navigation. Only the Focused Cell is in the tab order. Arrows, Tab and Shift+Tab, Home/End, Ctrl+Home/End, Page Up/Down and Ctrl+arrows move it, scrolling it into view and bringing focus back when it scrolls out and in again. The focused cell draws a 2px ring in the theme's `primary` colour. The Focused Cell lives in the stock TanStack `cellSelection` state, so `state.cellSelection` and `onCellSelectionChange` control it. The new headless `keyboardNavigationFeature` adds `grid.getFocusPosition()`, `grid.moveFocus(move)` and `grid.getFocusMoveForKey(event)`.
