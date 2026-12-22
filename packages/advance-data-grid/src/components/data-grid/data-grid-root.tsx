"use client"

import type { RowData } from "@tanstack/react-table"
import { useRef, type ComponentProps, type CSSProperties } from "react"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { useDataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  GridContext,
  LayoutContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { emptyMessages } from "@/components/data-grid/data-grid-empty-state"
import { cn } from "@/lib/utils"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  rowHeight?: number
  headerHeight?: number
}

export function DataGridRoot<TData extends RowData>({
  grid,
  rowHeight,
  headerHeight,
  className,
  style,
  children,
  ...props
}: DataGridRootProps<TData>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const layout = useDataGridVirtualizer(grid, {
    getScrollElement: () => scrollRef.current,
    rowHeight,
    headerHeight,
  })

  const emptyReason = grid.getEmptyReason()
  const rowCount = layout.loading
    ? -1
    : layout.headerRowCount + (emptyReason ? 1 : layout.rows.length)

  return (
    <GridContext value={grid as unknown as AnyDataGrid}>
      <LayoutContext value={layout as unknown as DataGridVirtualizer<RowData>}>
        <div
          ref={scrollRef}
          role="grid"
          aria-rowcount={rowCount}
          aria-busy={layout.loading || undefined}
          aria-colcount={layout.columns.length}
          tabIndex={0}
          data-slot="data-grid"
          className={cn(
            "isolate rounded-lg border border-border bg-background text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            className
          )}
          style={{ position: "relative", overflow: "auto", ...style }}
          {...props}
        >
          <div
            style={{
              position: "relative",
              width: layout.totalWidth,
              height: layout.totalHeight,
            }}
          >
            {children}
          </div>
        </div>
        <div role="status" data-slot="data-grid-status" style={visuallyHidden}>
          {layout.loading
            ? "Loading rows"
            : emptyReason
              ? emptyMessages[emptyReason]
              : ""}
        </div>
      </LayoutContext>
    </GridContext>
  )
}

const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
}
