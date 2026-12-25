---
"@prt-ts/advance-data-grid": patch
---

A date stored as text, such as `"2026-03-04"`, is now that day in every time zone. In time zones behind UTC, cells, the date editor and the Excel export showed the day before. Text that isn't a real day, such as `"2026-02-31"`, is shown as it is.
