"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import {
  useCallback,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
} from "react"

import type { GridCell } from "@/headless/features"
import {
  useColumnIndex,
  useGridContext,
} from "@/components/data-grid/data-grid-context"
import { useIsTabStop } from "@/components/data-grid/data-grid-focus"
import { cn } from "@/lib/utils"

export interface DataGridCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  cell: GridCell<TData>
}

export function DataGridCell<TData extends RowData = RowData>({
  cell,
  className,
  style,
  children,
  ref,
  onFocus,
  ...props
}: DataGridCellProps<TData>) {
  const grid = useGridContext("DataGridCell")
  const columnIndex = useColumnIndex("DataGridCell")
  const { focus, isTabStop } = useIsTabStop(cell.id)
  const element = useRef<HTMLDivElement | null>(null)
  const align = cell.column.getDataTypeDefinition().align

  const cellRef = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
      if (!node) return
      return () => {
        element.current = null
        if (typeof ref === "function") ref(null)
        else if (ref) ref.current = null
        if (node.contains(document.activeElement)) focus.park()
      }
    },
    [focus, ref]
  )

  useLayoutEffect(() => {
    const node = element.current
    if (!isTabStop || !focus.isActive() || !node) return
    if (!node.contains(document.activeElement)) {
      node.focus({ preventScroll: true })
    }
  }, [focus, isTabStop])

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event)
    if (!isTabStop) grid.setFocusedCell(cell.row.id, cell.column.id)
  }

  return (
    <div
      ref={cellRef}
      role="gridcell"
      aria-colindex={columnIndex + 1}
      tabIndex={isTabStop ? 0 : -1}
      data-slot="data-grid-cell"
      className={cn(
        "flex items-center overflow-hidden px-3 focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        align === "end" && "justify-end text-end tabular-nums",
        className
      )}
      style={{ flex: "none", width: cell.column.getSize(), ...style }}
      onFocus={handleFocus}
      {...props}
    >
      {children ?? flexRender(cell.column.columnDef.cell, cell.getContext())}
    </div>
  )
}
