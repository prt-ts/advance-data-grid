---
"@prt-ts/advance-data-grid": patch
---

Data Wrangler: values keep their own type. A column that mixes numbers and text no longer turns `1` into `"1"`, a `text` column type converts nothing, and Operations, statistics, pandas code and CSV, JSON and Excel exports handle mixed columns. **Change type** can turn a mixed column into text.
