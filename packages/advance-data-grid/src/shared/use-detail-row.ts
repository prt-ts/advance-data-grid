"use client"

import type { RowData } from "@tanstack/react-table"
import {
  createElement,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react"

import {
  createDetailRowStateStore,
  getDetailRowStateContext,
} from "@/headless/detail-row-state"
import type { GridRow } from "@/headless/features"
import { useRowPosition } from "@/shared/data-grid-context"
import { fadeIn, MotionContext } from "@/shared/data-grid-motion"

export interface DataGridDetailRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  row: GridRow<TData>
}

/** An open Detail Row: one cell across the visible width, which keeps the state of Grids inside it. */
export function useDetailRow<TData extends RowData>(
  row: GridRow<TData>,
  children: ReactNode,
  style: CSSProperties | undefined
) {
  const position = useRowPosition("DataGridDetailRow")
  const content = children ?? row.table.options.renderDetailRow?.({ row })
  const [states] = useState(() => createDetailRowStateStore(row.table, row.id))
  const cell = useRef<HTMLDivElement>(null)
  const motion = useContext(MotionContext)
  useLayoutEffect(() => {
    if (cell.current && motion.isActive()) fadeIn(cell.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the Detail Row opens
  }, [])
  return {
    rowProps: {
      role: "row",
      "aria-rowindex": position.ariaRowIndex + 1,
      "data-slot": "data-grid-detail-row",
      "data-detail-of": row.id,
      style: { display: "flex", minWidth: "100%", ...style },
    },
    cellProps: {
      ref: cell,
      role: "gridcell",
      "aria-colindex": 1,
      "aria-colspan": position.columns.length,
      "data-slot": "data-grid-detail-cell",
      style: {
        position: "sticky",
        insetInlineStart: 0,
        flex: "none",
        boxSizing: "border-box",
        width: position.viewportWidth || "100%",
        minWidth: 0,
      } as CSSProperties,
    },
    content: createElement(
      getDetailRowStateContext().Provider,
      { value: states },
      content
    ),
  }
}
