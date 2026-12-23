# Formulas

Users can type `=SUM(D1:D6)` or `=B1*C1` in a cell and see the result.

```tsx
import { applyEditTransactionToRows, DataGrid } from "@prt-ts/advance-data-grid"
import { createGridFormulas } from "@prt-ts/advance-data-grid/formulas"
import { useState } from "react"

interface Line {
  id: string
  price: number | string
  quantity: number
  total: number | string
}

const formulas = createGridFormulas()

const lineColumns: DataGridColumnDef<Line>[] = [
  {
    accessorKey: "price",
    header: "Price (A)",
    dataType: "currency",
    editable: true,
  },
  {
    accessorKey: "quantity",
    header: "Quantity (B)",
    dataType: "number",
    editable: true,
  },
  {
    accessorKey: "total",
    header: "Total (C)",
    dataType: "currency",
    editable: true,
    enableFormulas: true,
  },
]

export function Lines() {
  const [rows, setRows] = useState<Line[]>([
    { id: "l1", price: 10, quantity: 3, total: 0 },
  ])
  return (
    <DataGrid
      aria-label="Order lines"
      data={rows}
      columns={lineColumns}
      getRowId={(line) => line.id}
      formulas={formulas}
      onEditTransaction={(transaction) =>
        setRows((old) =>
          applyEditTransactionToRows(old, transaction, (line) => line.id)
        )
      }
    />
  )
}
```

- Create `formulas` once, outside the component.
- Turn formulas on for each column with `enableFormulas: true`.
- `A` is the first column with data, and `1` is the first row shown.
- The formula is stored with row ids. Sorting and filtering don't break it, so set `getRowId`.

## Functions

| Kind                    | Functions                                                                        |
| ----------------------- | -------------------------------------------------------------------------------- |
| Totals                  | `SUM`, `PRODUCT`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `COUNTBLANK`       |
| Totals with a condition | `COUNTIF`, `SUMIF`, `AVERAGEIF`                                                  |
| Logic                   | `IF`, `IFERROR`, `AND`, `OR`, `NOT`                                              |
| Numbers                 | `ROUND`, `ROUNDUP`, `ROUNDDOWN`, `ABS`, `INT`, `MOD`, `POWER`, `SQRT`            |
| Text                    | `CONCAT`, `CONCATENATE`, `LEN`, `UPPER`, `LOWER`, `TRIM`, `LEFT`, `RIGHT`, `MID` |
| Checks                  | `ISBLANK`, `ISNUMBER`, `ISTEXT`, `ISERROR`                                       |

## Add a function

```tsx
import { createGridFormulas } from "@prt-ts/advance-data-grid/formulas"

// =DISCOUNT(A1, 10) takes 10% off
const formulas = createGridFormulas({
  functions: {
    DISCOUNT: (value, percent) => Number(value) * (1 - Number(percent) / 100),
  },
})
```

## Errors

| Shown     | Meaning                        |
| --------- | ------------------------------ |
| `#DIV/0!` | Divided by zero                |
| `#VALUE!` | The wrong kind of value        |
| `#REF!`   | The cell doesn't exist         |
| `#NAME?`  | Unknown function               |
| `#NUM!`   | The number can't be worked out |
| `#N/A`    | No value available             |
| `#CYCLE!` | The formula uses its own cell  |
| `#ERROR!` | The formula can't be read      |

To run formulas without a Grid, use `createFormulaEngine` from the same entry.
