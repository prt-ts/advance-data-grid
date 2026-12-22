---
"@prt-ts/advance-data-grid": minor
---

Add the formula engine at `@prt-ts/advance-data-grid/formulas`. `createFormulaEngine()` holds cells by A1 address, evaluates formulas with arithmetic, comparison, `&`, cell and range references, and common functions (SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, COUNTIF, SUMIF, AVERAGEIF, IF, IFERROR, AND, OR, NOT, ROUND, ROUNDUP, ROUNDDOWN, CONCAT, LEN, LEFT, RIGHT, MID and more). Errors are `FormulaError` values such as `#DIV/0!`, `#VALUE!`, `#NAME?` and `#CYCLE!` for circular references. Custom functions can be passed in or registered. The entry has no React dependency and runs in server code.
