"use client"

import type { RowData } from "@tanstack/react-table"
import {
  createElement,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react"

import type { GridRow } from "@/headless/features"
import {
  createDetailRowStateStore,
  getDetailRowStateContext,
} from "@/headless/detail-row-state"
import { useRowPosition } from "@/components/data-grid/data-grid-context"
import { fadeIn, MotionContext } from "@/components/data-grid/data-grid-motion"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridDetailRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  row: GridRow<TData>
}

/** The open Detail Row under `row`: one cell across the visible width; `children` replace `renderDetailRow`. */
export const DataGridDetailRow = forwardRef(function DataGridDetailRow<
  TData extends RowData = RowData,
>({
  row,
  className,
  style,
  children,
  ...props
}: DataGridDetailRowProps<TData>) {
  const position = useRowPosition("DataGridDetailRow")
  const content = children ?? row.table.options.renderDetailRow?.({ row })
  const [states] = useState(() => createDetailRowStateStore(row.table, row.id))
  const cell = useRef<HTMLDivElement>(null)
  const motion = useContext(MotionContext)
  useLayoutEffect(() => {
    if (cell.current && motion.isActive()) fadeIn(cell.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the Detail Row opens
  }, [])
  return (
    <div
      role="row"
      aria-rowindex={position.ariaRowIndex + 1}
      data-slot="data-grid-detail-row"
      className={cn("border-b border-border bg-muted/30", className)}
      style={{ display: "flex", minWidth: "100%", ...style }}
      {...props}
    >
      <div
        ref={cell}
        role="gridcell"
        aria-colindex={1}
        aria-colspan={position.columns.length}
        data-slot="data-grid-detail-cell"
        className="p-3"
        style={{
          position: "sticky",
          insetInlineStart: 0,
          flex: "none",
          boxSizing: "border-box",
          width: position.viewportWidth || "100%",
          minWidth: 0,
        }}
      >
        {createElement(
          getDetailRowStateContext().Provider,
          { value: states },
          content
        )}
      </div>
    </div>
  )
})
