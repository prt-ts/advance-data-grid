// What the docs' code examples share. `npm run docs:check` type-checks them against this.
import type { ComponentProps, ReactElement } from "react"
import type * as Package from "@prt-ts/advance-data-grid"

declare global {
  interface Order {
    id: string
    product: string
    status: string
    quantity: number
    price: number
    discount: number
    orderedOn: string
    inStock: boolean
    notes: string
  }
  const orders: Order[]
  const setOrders: import("react").Dispatch<
    import("react").SetStateAction<Order[]>
  >
  const columns: Package.DataGridColumnDef<Order>[]
  const grid: Package.DataGridInstance<Order>
  const DataGrid: typeof Package.DataGrid
  const OrderLines: (props: { orderId: string }) => ReactElement
  const useState: (typeof import("react"))["useState"]
  type DataGridColumnDef<T extends object> = Package.DataGridColumnDef<T>
  type DivProps = ComponentProps<"div">
}
