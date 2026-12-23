---
"@prt-ts/advance-data-grid": minor
---

Cell right-click menu: right-click, Shift+F10 or the Menu key on a cell opens Copy, Copy with headers, Cut, Paste, Export, Pin row and Auto-size. Capabilities add items with `getCellMenuItems` on their feature; consumers add, remove or reorder them with `cellMenuItems`, replace the menu with `cellMenu`, or turn it off with `enableCellMenu: false`.
