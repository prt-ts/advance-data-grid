---
"@prt-ts/advance-data-grid": minor
---

Popup Cell Editors: a Cell Editor with `placement: "popup"` opens next to the cell and keeps focus until it closes. New built-in editors `longText` (multi-line, Alt+Enter adds a line), `date`, `datetime` (typed in the user's locale, with a calendar) and `time` (typed or picked from half-hour slots). Date and datetime columns are now editable, a new `time` data type formats "HH:mm" values, and `parseLocaleDate`, `parseLocaleDateTime` and `parseLocaleTime` read typed or pasted text.
