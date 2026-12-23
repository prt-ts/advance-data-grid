---
"@prt-ts/advance-data-grid": minor
---

Formulas in the Grid: columns with `enableFormulas` accept input starting with "=" (for example `=SUM(D1:D6)` or `=B1*C1`), show the result and recalculate when the cells they use change. Pass `formulas={createGridFormulas({ functions })}` from the `formulas` entry. References are stored by column id and row id, so they follow rows through sorting and filtering; the Cell Editor shows them as A1 references. Formula errors show on the cell with a message from the text table.
