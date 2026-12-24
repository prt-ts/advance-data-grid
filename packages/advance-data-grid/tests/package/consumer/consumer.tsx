import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { DataGridChart } from "@prt-ts/advance-data-grid/charts"
import { exportToExcel } from "@prt-ts/advance-data-grid/excel"
import {
  DataGrid as FluentDataGrid,
  type DataGridColumnDef as FluentColumnDef,
} from "@prt-ts/advance-data-grid/fluent"
import { DataWrangler as FluentDataWrangler } from "@prt-ts/advance-data-grid/fluent/wrangler"
import { createFormulaEngine } from "@prt-ts/advance-data-grid/formulas"
import {
  createDataGridColumnHelper,
  useDataGrid,
} from "@prt-ts/advance-data-grid/headless"
import {
  DataWrangler,
  useDataWrangler,
} from "@prt-ts/advance-data-grid/wrangler"

type IsAny<T> = 0 extends 1 & T ? true : false
type NotAny<T> = IsAny<T> extends true ? never : T
const typed = <T,>(value: NotAny<T>) => value

typed<typeof DataGrid>(DataGrid)
typed<typeof FluentDataGrid>(FluentDataGrid)
typed<typeof DataGridChart>(DataGridChart)
typed<typeof exportToExcel>(exportToExcel)
typed<typeof createFormulaEngine>(createFormulaEngine)
typed<typeof useDataGrid>(useDataGrid)
typed<typeof DataWrangler>(DataWrangler)
typed<typeof FluentDataWrangler>(FluentDataWrangler)
typed<typeof useDataWrangler>(useDataWrangler)

interface Order {
  id: string
  quantity: number
}

const orders: Order[] = [{ id: "o1", quantity: 2 }]
const helper = createDataGridColumnHelper<Order>()

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "id", header: "Order" },
  {
    accessorKey: "quantity",
    dataType: "number",
    cell: ({ row }) => {
      const order: Order = typed<typeof row.original>(row.original)
      // @ts-expect-error -- the row type has no such field
      void row.original.missing
      return order.quantity
    },
  },
]

helper.accessor("quantity", {
  cell: ({ getValue }) => {
    const value = getValue()
    typed<typeof value>(value).toFixed()
    // @ts-expect-error -- the value is a number
    return value.toUpperCase()
  },
})
// @ts-expect-error -- not a field of the row
helper.accessor("missing", {})

export function Orders() {
  const grid = useDataGrid({ data: orders, columns })
  const original = grid.getRowModel().rows[0]!.original
  typed<typeof original>(original).quantity.toFixed()
  void exportToExcel(grid).then(
    (bytes) => typed<typeof bytes>(bytes).byteLength
  )

  return (
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => typed<typeof order>(order).id}
    />
  )
}

const fluentColumns: FluentColumnDef<Order>[] = columns

export function FluentOrders() {
  return (
    <FluentDataGrid
      aria-label="Orders"
      data={orders}
      columns={fluentColumns}
      getRowId={(order) => typed<typeof order>(order).id}
    />
  )
}
