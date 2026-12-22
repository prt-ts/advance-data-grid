"use client"

import type { RowData } from "@tanstack/react-table"
import { useId, useRef, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { useDataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  GridContext,
  LayoutContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { DataGridDndContext } from "@/components/data-grid/data-grid-dnd"
import { cn } from "@/lib/utils"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  rowHeight?: number
  headerHeight?: number
  /** Rendered above the scroll area, inside the grid's contexts (e.g. `<DataGridGroupPanel />`). */
  toolbar?: ReactNode
}

export function DataGridRoot<TData extends RowData>({
  grid,
  rowHeight,
  headerHeight,
  toolbar,
  className,
  style,
  children,
  ...props
}: DataGridRootProps<TData>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const dndId = useId()
  const layout = useDataGridVirtualizer(grid, {
    getScrollElement: () => scrollRef.current,
    rowHeight,
    headerHeight,
  })

  return (
    <GridContext value={grid as unknown as AnyDataGrid}>
      <LayoutContext value={layout as unknown as DataGridVirtualizer<RowData>}>
        <DataGridDndContext id={dndId} grid={grid as unknown as AnyDataGrid}>
          {toolbar}
          <div
            ref={scrollRef}
            role={
              grid.getIsTreeData() || grid.getIsRowGrouping()
                ? "treegrid"
                : "grid"
            }
            aria-rowcount={layout.headerRowCount + layout.rows.length}
            aria-colcount={layout.columns.length}
            aria-describedby={
              layout.columns.some((column) => column.getCanReorder())
                ? dndId
                : undefined
            }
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
        </DataGridDndContext>
      </LayoutContext>
    </GridContext>
  )
}
