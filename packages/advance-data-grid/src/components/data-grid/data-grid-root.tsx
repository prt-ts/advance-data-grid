"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import type { DataGridRowHeight } from "@/headless/use-data-grid-virtualizer"
import { DataGridDragPreview } from "@/components/data-grid/data-grid-drag-preview"
import { DataGridFind } from "@/components/data-grid/data-grid-find"
import { DataGridHelp } from "@/components/data-grid/data-grid-help"
import { ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import {
  ResizableAsideContext,
  type DataGridStripes,
} from "@/shared/data-grid-context"
import {
  DataGridContentContext,
  DataGridFocusGuard,
  DataGridRootContext,
  useDataGridRoot,
} from "@/shared/use-data-grid-root"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  /** Row height in pixels, a function per row, or automatic; the density's height when omitted. */
  rowHeight?: DataGridRowHeight<TData>
  /** First guess of an automatic row height, in pixels. */
  estimatedRowHeight?: number
  /** First guess of a Detail Row's height, in pixels. */
  estimatedDetailRowHeight?: number
  /** Height of a header row in pixels; the density's when omitted. */
  headerHeight?: number
  /** Rendered above the scroll area, inside the grid's contexts (e.g. `<DataGridGroupPanel />`). */
  toolbar?: ReactNode
  /** Rendered beside the scroll area at its end (e.g. `<DataGridSidePanel />`, which must not be wrapped in another element). */
  aside?: ReactNode
  /** The find bar Ctrl/Cmd+F opens; `<DataGridFind />` when omitted, `null` for none. */
  find?: ReactNode
  /** Rows and columns glide when they move (filter, drags, expand, resize, pin; not sort); default true. Off with `prefers-reduced-motion`. */
  animate?: boolean
  /** Tints every other column or row, in the `--data-grid-stripe` color. */
  striped?: DataGridStripes
  /** Draws lines between the columns too, so every cell has a border. */
  bordered?: boolean
}

export const DataGridRoot = forwardRef(function DataGridRoot<
  TData extends RowData,
>({
  grid,
  rowHeight,
  estimatedRowHeight,
  estimatedDetailRowHeight,
  headerHeight,
  toolbar,
  aside,
  find,
  animate,
  striped,
  bordered,
  className,
  style,
  children,
  onKeyDown,
  onFocus,
  onBlur,
  onMouseDown,
  onMouseUp,
  onContextMenu,
  ref,
  ...props
}: DataGridRootProps<TData>) {
  const { rootProps, contentStyle, canFind, context } = useDataGridRoot({
    grid,
    rowHeight,
    estimatedRowHeight,
    estimatedDetailRowHeight,
    headerHeight,
    style,
    onKeyDown,
    onFocus,
    onBlur,
    onMouseDown,
    onMouseUp,
    onContextMenu,
    ref,
  })

  const scrollArea = (
    <>
      <div
        {...rootProps}
        className={cn(
          "isolate rounded-lg border border-border bg-background text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          className
        )}
        {...props}
      >
        <div style={contentStyle}>
          <DataGridContentContext
            context={context}
            striped={striped}
            bordered={bordered}
          >
            {children}
          </DataGridContentContext>
        </div>
      </div>
      <DataGridFocusGuard />
    </>
  )

  return (
    <DataGridRootContext
      context={context}
      animate={animate}
      striped={striped}
      bordered={bordered}
      DragPreview={DataGridDragPreview}
    >
      {toolbar}
      {find === undefined && canFind ? <DataGridFind /> : find}
      <DataGridHelp />
      {aside ? (
        <ResizablePanelGroup
          data-slot="data-grid-main"
          className="min-h-0 flex-1"
          resizeTargetMinimumSize={{ coarse: 20, fine: 6 }}
        >
          <ResizablePanel className="flex">{scrollArea}</ResizablePanel>
          <ResizableAsideContext.Provider value={true}>
            {aside}
          </ResizableAsideContext.Provider>
        </ResizablePanelGroup>
      ) : (
        scrollArea
      )}
    </DataGridRootContext>
  )
})
