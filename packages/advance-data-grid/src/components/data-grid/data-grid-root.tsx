"use client"

import type { RowData } from "@tanstack/react-table"
import { useRef, type ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useDataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  GridContext,
  LayoutContext,
} from "@/components/data-grid/data-grid-context"
import { cn } from "@/lib/utils"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, any>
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

  return (
    <GridContext value={grid as DataGridInstance<any, any>}>
      <LayoutContext value={layout}>
        <div
          ref={scrollRef}
          role="grid"
          aria-rowcount={layout.headerRowCount + layout.rows.length}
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
      </LayoutContext>
    </GridContext>
  )
}
