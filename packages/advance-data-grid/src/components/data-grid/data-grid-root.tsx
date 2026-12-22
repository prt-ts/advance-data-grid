"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import type {
  DataGridRowHeight,
  DataGridVirtualizer,
} from "@/headless/use-data-grid-virtualizer"
import { useDataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  GridContext,
  LayoutContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { DataGridDndContext } from "@/components/data-grid/data-grid-dnd"
import { emptyMessages } from "@/components/data-grid/data-grid-empty-state"
import { DataGridSortAnnouncer } from "@/components/data-grid/data-grid-sort-announcer"
import { cn } from "@/lib/utils"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  rowHeight?: DataGridRowHeight<TData>
  estimatedRowHeight?: number
  headerHeight?: number
  /** Rendered above the scroll area, inside the grid's contexts (e.g. `<DataGridGroupPanel />`). */
  toolbar?: ReactNode
}

export function DataGridRoot<TData extends RowData>({
  grid,
  rowHeight,
  estimatedRowHeight,
  headerHeight,
  toolbar,
  className,
  style,
  children,
  ...props
}: DataGridRootProps<TData>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const dndId = useId()
  const [draggedRowId, setDraggedRowId] = useState<string | null>(null)
  const layout = useDataGridVirtualizer(grid, {
    getScrollElement: () => scrollRef.current,
    rowHeight,
    estimatedRowHeight,
    headerHeight,
    keepRowId: draggedRowId,
  })

  const emptyReason = grid.getEmptyReason()
  const rowCount = layout.loading
    ? -1
    : layout.headerRowCount +
      (emptyReason
        ? 1
        : layout.topRows.length + layout.rows.length + layout.bottomRows.length)
  const density = grid.getDensityMetrics()

  return (
    <GridContext value={grid as unknown as AnyDataGrid}>
      <LayoutContext value={layout as unknown as DataGridVirtualizer<RowData>}>
        <DataGridDndContext
          id={dndId}
          grid={grid as unknown as AnyDataGrid}
          onRowDragChange={setDraggedRowId}
        >
          {toolbar}
          <div
            ref={scrollRef}
            role={
              grid.getIsTreeData() || grid.getIsRowGrouping()
                ? "treegrid"
                : "grid"
            }
            aria-rowcount={rowCount}
            aria-busy={layout.loading || undefined}
            aria-colcount={layout.columns.length}
            aria-multiselectable={
              grid.options.enableRowSelection &&
              grid.options.enableMultiRowSelection !== false
                ? true
                : undefined
            }
            aria-describedby={
              layout.columns.some((column) => column.getCanReorder())
                ? dndId
                : undefined
            }
            tabIndex={0}
            data-slot="data-grid"
            data-density={grid.getDensity()}
            className={cn(
              "isolate rounded-lg border border-border bg-background text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              className
            )}
            style={
              {
                position: "relative",
                overflow: "auto",
                "--data-grid-cell-padding-inline": `${density.cellPaddingInline}px`,
                ...style,
              } as CSSProperties
            }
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
          <div
            aria-live="polite"
            aria-atomic
            data-slot="data-grid-status"
            style={visuallyHidden}
          >
            {layout.loading
              ? "Loading rows"
              : emptyReason
                ? emptyMessages[emptyReason]
                : ""}
          </div>
          <DataGridSortAnnouncer grid={grid as unknown as AnyDataGrid} />
        </DataGridDndContext>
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
