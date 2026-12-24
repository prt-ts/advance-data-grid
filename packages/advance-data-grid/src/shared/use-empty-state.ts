"use client"

import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react"

import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"
import { emptyMessage } from "@/shared/empty-state"
import { useMergedRef } from "@/lib/use-merged-ref"

/** The row shown when there are no rows, kept as wide as the Grid's view. */
export function useEmptyState({
  reason,
  ref,
  style,
}: { reason: DataGridEmptyReason } & Pick<
  ComponentProps<"div">,
  "ref" | "style"
>) {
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

  return {
    rowProps: {
      ref: rowRef,
      role: "row",
      "aria-rowindex": layout.headerRowCount + 1,
      "data-slot": "data-grid-empty-state",
      "data-reason": reason,
      style: {
        position: "sticky",
        insetInlineStart: 0,
        display: "flex",
        width: viewportWidth ?? "100%",
        ...style,
      } as CSSProperties,
    },
    cellProps: {
      role: "gridcell",
      "aria-colindex": 1,
      "aria-colspan": layout.columns.length || undefined,
    },
    message: emptyMessage(grid, reason),
    /** Set when filters hide every row. */
    clearFilters:
      reason === "no-matches"
        ? {
            label: grid.getText().clearFilters,
            run: () => grid.clearAllFilters(),
          }
        : undefined,
  }
}
