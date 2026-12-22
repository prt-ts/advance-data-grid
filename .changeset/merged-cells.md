---
"@prt-ts/advance-data-grid": minor
---

Merged cells: columns can merge repeated values down rows (`spanRows`) and span columns by rule (`spanColumns`), using TanStack Table's cell spanning. Merged cells draw correctly with virtual scrolling, keep their label in view while scrolling through a long merge, and Cell Range selection and focus movement treat a merged cell as one.
