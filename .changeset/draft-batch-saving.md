---
"@prt-ts/advance-data-grid": minor
---

Draft and batch saving: `editOwnership` (`controlled` or `uncontrolled`, where the Grid keeps a Draft over `data`) and `commitMode` (`immediate` or `batch`). Dirty Cells are marked on screen and with an accessible description; `grid.getDraftChanges()`, `saveDraft()` and `discardDraft()` work from code, `onSaveDraft` receives the saved changes, and the ready-made grid shows Save and Discard in batch Commit Mode (`DataGridDraftActions` block).
