"use client"

import { downloadWranglerExcel } from "@prt-ts/advance-data-grid/excel"
import { MonacoJsonView } from "@prt-ts/advance-data-grid/monaco"
import { useMemo } from "react"

import { makeOrders } from "@/examples/nested-orders"
import { DataWrangler } from "@/examples/ui"

export function DataWranglerNestedExample() {
  const orders = useMemo(() => makeOrders(500), [])
  return (
    <DataWrangler
      aria-label="Orders"
      data={orders}
      frozenColumns={1}
      fileName="orders.json"
      excel={downloadWranglerExcel}
      jsonView={MonacoJsonView}
    />
  )
}
