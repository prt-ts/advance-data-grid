---
"@prt-ts/advance-data-grid": minor
---

Validation: column `validate` runs instant or async checks on every edit. Invalid and pending cells show their state (`aria-invalid`, `aria-busy`, error mark), errors are announced, and they stay in the Draft and are left out of saves (`saveDraft()` returns them; `DataGridDraftActions` tells the user). Results of earlier edits are ignored.
