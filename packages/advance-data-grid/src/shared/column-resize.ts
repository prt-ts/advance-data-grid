import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties } from "react"

import type { GridHeader } from "@/headless/features"
import { fitColumnToContent } from "@/headless/fit-column-to-content"

/** A header's resize handle: a drag resizes the column, a double-click fits it to its content. */
export function getResizeHandleProps<TData extends RowData>({
  header,
  style,
  onDoubleClick,
  onPointerDown,
}: {
  header: GridHeader<TData>
} & Pick<ComponentProps<"div">, "style" | "onDoubleClick" | "onPointerDown">) {
  if (!header.column.getCanResize()) return undefined
  const startResize = header.getResizeHandler()
  const resize = (event: unknown) => {
    const { id, table } = header.column
    table.holdColumnsBefore(id)
    startResize(event)
  }
  return {
    "aria-hidden": true,
    "data-slot": "data-grid-column-resize-handle",
    "data-resizing": header.column.getIsResizing() || undefined,
    style: {
      position: "absolute",
      top: 0,
      bottom: 0,
      insetInlineEnd: 0,
      width: 8,
      cursor: "col-resize",
      touchAction: "none",
      userSelect: "none",
      ...style,
    } as CSSProperties,
    onPointerDown: (event) => {
      // keeps a resize from starting a column drag
      event.stopPropagation()
      onPointerDown?.(event)
    },
    onMouseDown: resize,
    onTouchStart: resize,
    onDoubleClick: (event) => {
      onDoubleClick?.(event)
      const grid = event.currentTarget.closest('[data-slot="data-grid"]')
      if (grid && !event.defaultPrevented) {
        fitColumnToContent(grid, header.column)
      }
    },
  } satisfies ComponentProps<"div"> & Record<`data-${string}`, unknown>
}
