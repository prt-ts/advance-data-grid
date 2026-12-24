"use client"

import type { ComponentProps } from "react"

import {
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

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

/** Stands in for a block of Server Row Model rows that failed to load, with a retry. */
export const DataGridRowsError = forwardRef(function DataGridRowsError({
  startRow,
  endRow,
  ariaRowIndex,
  stickyTop = 0,
  className,
  style,
  children,
  ...props
}: DataGridRowsErrorProps) {
  const grid = useGridContext("DataGridRowsError")
  const layout = useLayoutContext("DataGridRowsError")
  const measured = layout.rowVirtualizer.measurementsCache
  const top = measured[startRow]?.start ?? 0
  const bottom = measured[endRow - 1]?.end ?? top
  const text = grid.getText()
  return (
    <div
      role="row"
      aria-rowindex={ariaRowIndex}
      data-slot="data-grid-rows-error"
      className={cn("border-b border-border bg-destructive/5", className)}
      style={{
        position: "absolute",
        top,
        insetInlineStart: 0,
        minWidth: "100%",
        height: bottom - top,
        ...style,
      }}
      {...props}
    >
      <div
        role="gridcell"
        aria-colindex={1}
        aria-colspan={layout.columns.length || undefined}
        className="flex items-center gap-3 px-3 py-2 text-sm text-destructive"
        style={{
          position: "sticky",
          top: stickyTop,
          insetInlineStart: 0,
          width: layout.viewportWidth || "100%",
          boxSizing: "border-box",
        }}
      >
        {children ?? (
          <>
            <span>{text.rowsLoadFailed}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => grid.retryServerRows()}
            >
              {text.retryLoadingRows}
            </Button>
          </>
        )}
      </div>
    </div>
  )
})
