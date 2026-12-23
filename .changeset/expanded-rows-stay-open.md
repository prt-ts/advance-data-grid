---
"@prt-ts/advance-data-grid": patch
---

Expanded rows (Detail Rows, groups and tree rows) stay open when `data` is replaced, for example after an edit or a row drag; set `autoResetExpanded` for the old behavior. Selected rows are highlighted in apps that import `shadcn/tailwind.css`, and keep the highlight under the pointer.
