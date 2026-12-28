"use client"

import { MonacoJsonView } from "@prt-ts/advance-data-grid/monaco"
import { useMemo, useState, type CSSProperties } from "react"

import { makeOrders } from "@/examples/nested-orders"
import { Button, DataWrangler, OptionPicker } from "@/examples/ui"

// see-through, so they work on a light and a dark background
const statusColors: Record<string, string> = {
  paid: "rgb(34 197 94 / 0.18)",
  shipped: "rgb(59 130 246 / 0.18)",
  delayed: "rgb(245 158 11 / 0.22)",
  returned: "rgb(239 68 68 / 0.18)",
}

// outside the component, so the rows are not drawn again on every render
function cellStyle(value: unknown, column: string): CSSProperties | undefined {
  if (column === "status") {
    return { backgroundColor: statusColors[String(value)] }
  }
  if (column === "total" && Number(value) > 1_500) return { fontWeight: 700 }
  return undefined
}

const noOrders: object[] = []

export function DataWranglerReviewExample() {
  const all = useMemo(() => makeOrders(400), [])
  const [groupBy, setGroupBy] = useState("status")
  const [shown, setShown] = useState<"all" | "loading" | "none">("all")

  const reload = () => {
    setShown("loading")
    setTimeout(() => setShown("all"), 1_500)
  }
  return (
    <DataWrangler
      aria-label="Orders to review"
      readOnly
      data={shown === "all" ? all : noOrders}
      loading={shown === "loading"}
      emptyState="No orders to review today."
      frozenColumns={1}
      cellStyle={cellStyle}
      groupBy={groupBy === "none" ? undefined : groupBy}
      jsonView={MonacoJsonView}
      defaultAnalysisOpen={false}
      actions={() => (
        <>
          <OptionPicker
            label="Group by"
            value={groupBy}
            onValueChange={setGroupBy}
            options={[
              { value: "none", content: "No groups" },
              { value: "status", content: "Status" },
              { value: "total", content: "Total" },
            ]}
          />
          <Button onClick={reload}>Reload</Button>
          <Button onClick={() => setShown("none")}>Show empty</Button>
        </>
      )}
    />
  )
}
