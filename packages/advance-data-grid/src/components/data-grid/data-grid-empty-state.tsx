"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridText } from "@/headless/grid-text"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import {
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { Button } from "@/components/ui/button"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridEmptyStateContext<TData extends RowData = RowData> {
  reason: DataGridEmptyReason
  grid: DataGridInstance<TData, unknown>
  clearFilters: () => void
}

export function emptyMessage(
  grid: { getText: () => DataGridText },
  reason: DataGridEmptyReason
) {
  const text = grid.getText()
  return reason === "no-matches" ? text.noMatchingRows : text.noRows
}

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
  const grid = useGridContext("DataGridEmptyState")
  const layout = useLayoutContext("DataGridEmptyState")
  const element = useRef<HTMLDivElement>(null)
  const rowRef = useMergedRef(ref, element)
  const [viewportWidth, setViewportWidth] = useState<number>()

  useLayoutEffect(() => {
    const scroller = element.current?.closest<HTMLElement>(
      '[data-slot="data-grid"]'
    )
    if (!scroller) return
    const observer = new ResizeObserver(() =>
      setViewportWidth(scroller.clientWidth)
    )
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={rowRef}
      role="row"
      aria-rowindex={layout.headerRowCount + 1}
      data-slot="data-grid-empty-state"
      data-reason={reason}
      className={className}
      style={{
        position: "sticky",
        insetInlineStart: 0,
        display: "flex",
        width: viewportWidth ?? "100%",
        ...style,
      }}
      {...props}
    >
      <div
        role="gridcell"
        aria-colindex={1}
        aria-colspan={layout.columns.length || undefined}
        className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-10 text-center text-muted-foreground"
      >
        {children ?? (
          <>
            <span>{emptyMessage(grid, reason)}</span>
            {reason === "no-matches" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => grid.clearAllFilters()}
              >
                {grid.getText().clearFilters}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
})

export function renderEmptyState<TData extends RowData>(
  grid: DataGridInstance<TData, unknown>,
  render?: (context: DataGridEmptyStateContext<TData>) => ReactNode
) {
  const reason = grid.getEmptyReason()
  if (!reason) return null
  return (
    <DataGridEmptyState reason={reason}>
      {render?.({ reason, grid, clearFilters: () => grid.clearAllFilters() })}
    </DataGridEmptyState>
  )
}
