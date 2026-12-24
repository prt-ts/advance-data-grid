"use client"

import type { ComponentProps } from "react"

import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import { useEmptyState } from "@/shared/use-empty-state"
import { Button } from "@/components/ui/button"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridEmptyStateProps extends Omit<
  ComponentProps<"div">,
  "role"
> {
  reason: DataGridEmptyReason
}

export const DataGridEmptyState = forwardRef(function DataGridEmptyState({
  reason,
  className,
  style,
  children,
  ref,
  ...props
}: DataGridEmptyStateProps) {
  const { rowProps, cellProps, message, clearFilters } = useEmptyState({
    reason,
    ref,
    style,
  })
  return (
    <div {...rowProps} className={className} {...props}>
      <div
        {...cellProps}
        className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-10 text-center text-muted-foreground"
      >
        {children ?? (
          <>
            <span>{message}</span>
            {clearFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters.run}>
                {clearFilters.label}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
})
