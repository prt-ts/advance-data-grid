"use client"

import {
  useRowsError,
  type DataGridRowsErrorProps,
} from "@/shared/use-rows-error"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridRowsErrorProps } from "@/shared/use-rows-error"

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
  const { rowProps, cellProps, message, retryLabel, retry } = useRowsError({
    startRow,
    endRow,
    ariaRowIndex,
    stickyTop,
    style,
  })
  return (
    <div
      {...rowProps}
      className={cn("border-b border-border bg-destructive/5", className)}
      {...props}
    >
      <div
        {...cellProps}
        className="flex items-center gap-3 px-3 py-2 text-sm text-destructive"
      >
        {children ?? (
          <>
            <span>{message}</span>
            <Button variant="outline" size="sm" onClick={retry}>
              {retryLabel}
            </Button>
          </>
        )}
      </div>
    </div>
  )
})
