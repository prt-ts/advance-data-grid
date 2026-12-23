---
"@prt-ts/advance-data-grid": minor
---

New `DataWrangler` component in the `/wrangler` entry, for exploring and cleaning tabular data step by step. Column headers show missing and distinct values and a small chart; a data summary lists statistics for the table or one column. 25 operations (sort, filter, find and replace, change type, fill missing values, split text, one-hot encode, group by and more) preview what they add, remove or change before you apply them. Applied steps can be viewed, edited, removed, undone and redone, and are plain data you can save. The generated pandas code does the same as the steps. `parseCsv` reads a CSV file, `applyWranglerSteps` runs saved steps without UI, `useDataWrangler` holds the state for your own UI, and the `operations` prop takes your own operations.
