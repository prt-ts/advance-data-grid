"use client"

import type { ComponentProps, CSSProperties } from "react"

import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"

export interface DataGridRowsErrorProps extends Omit<
  ComponentProps<"div">,
  "role"
> {
  /** First row of the failed block. */
  startRow: number
  /** Row after the failed block. */
  endRow: number
  ariaRowIndex: number
  /** Where the message sticks while the block scrolls by. */
  stickyTop?: number
}

/** The place of a block of Server Row Model rows that failed to load, and its message. */
export function useRowsError({
  startRow,
  endRow,
  ariaRowIndex,
  stickyTop,
  style,
}: Pick<
  DataGridRowsErrorProps,
  "startRow" | "endRow" | "ariaRowIndex" | "stickyTop" | "style"
>) {
  const grid = useGridContext("DataGridRowsError")
  const layout = useLayoutContext("DataGridRowsError")
  const measured = layout.rowVirtualizer.measurementsCache
  const top = measured[startRow]?.start ?? 0
  const bottom = measured[endRow - 1]?.end ?? top
  const text = grid.getText()
  return {
    rowProps: {
      role: "row",
      "aria-rowindex": ariaRowIndex,
      "data-slot": "data-grid-rows-error",
      style: {
        position: "absolute",
        top,
        insetInlineStart: 0,
        minWidth: "100%",
        height: bottom - top,
        ...style,
      } as CSSProperties,
    },
    cellProps: {
      role: "gridcell",
      "aria-colindex": 1,
      "aria-colspan": layout.columns.length || undefined,
      style: {
        position: "sticky",
        top: stickyTop,
        insetInlineStart: 0,
        width: layout.viewportWidth || "100%",
        boxSizing: "border-box",
      } as CSSProperties,
    },
    message: text.rowsLoadFailed,
    retryLabel: text.retryLoadingRows,
    retry: () => grid.retryServerRows(),
  }
}
