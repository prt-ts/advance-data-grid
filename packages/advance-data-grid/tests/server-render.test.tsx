import "./host-theme.css"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test, vi } from "vitest"

interface Order {
  id: string
  product: string
  ordered: Date
}

const orders: Order[] = Array.from({ length: 200 }, (_, index) => ({
  id: `o${index}`,
  product: `Product ${index}`,
  ordered: new Date(2026, 0, 1, index),
}))
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product" },
  { accessorKey: "ordered", header: "Ordered", dataType: "datetime" },
]

const app = (
  <DataGrid
    aria-label="Orders"
    data={orders}
    columns={columns}
    getRowId={(order) => order.id}
    style={{ height: 300, width: 500 }}
  />
)

let root: Root | undefined
const host = document.createElement("div")
afterEach(() => {
  root?.unmount()
  host.remove()
})
const count = (slot: string) =>
  host.querySelectorAll(`[data-slot="${slot}"]`).length

test("the server's page shows the headers and a skeleton, and rows take over in the browser", async () => {
  // React 18 says on the server that layout effects don't run there
  const log = console.error
  const errors: string[] = []
  console.error = (message: unknown) => {
    if (!String(message).includes("useLayoutEffect does nothing")) {
      errors.push(String(message))
    }
  }
  host.innerHTML = renderToString(app)
  console.error = log
  expect(errors).toEqual([])
  document.body.append(host)
  expect(
    [...host.querySelectorAll('[role="columnheader"]')].map((header) =>
      header.textContent.trim()
    )
  ).toEqual(["Product", "Ordered"])
  expect(count("data-grid-skeleton-row")).toBeGreaterThan(10)
  expect(host.textContent).not.toContain("Product 1")

  const onRecoverableError = vi.fn()
  root = hydrateRoot(host, app, { onRecoverableError })
  await expect.poll(() => host.textContent).toContain("Product 1")
  expect(count("data-grid-skeleton-row")).toBe(0)
  // only the rows in view, as in any other Grid
  expect(count("data-grid-row")).toBeLessThan(30)
  expect(onRecoverableError).not.toHaveBeenCalled()
})
