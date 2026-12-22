"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react"

import type { DataGridFeatures, DataGridInstance } from "@/headless/features"
import type { FocusPosition } from "@/headless/keyboard-navigation-feature"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { useDataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  GridContext,
  LayoutContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { FocusContext, GridFocus } from "@/components/data-grid/data-grid-focus"
import { cn } from "@/lib/utils"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  rowHeight?: number
  headerHeight?: number
}

type AnyPosition = FocusPosition<DataGridFeatures, RowData>

export function DataGridRoot<TData extends RowData>({
  grid,
  rowHeight,
  headerHeight,
  className,
  style,
  children,
  onKeyDown,
  onFocus,
  onBlur,
  onMouseDown,
  onMouseUp,
  ...props
}: DataGridRootProps<TData>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pointerDown = useRef(false)
  const [focus] = useState(() => new GridFocus())
  const layout = useDataGridVirtualizer(grid, {
    getScrollElement: () => scrollRef.current,
    rowHeight,
    headerHeight,
  })

  const anyGrid = grid as unknown as AnyDataGrid
  const selection = anyGrid.atoms.cellSelection
  useSyncExternalStore(
    (listener) => {
      const subscription = selection.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => selection.get(),
    () => selection.get()
  )
  const position = anyGrid.getFocusPosition() as AnyPosition | undefined
  const tabStop = position?.cell.id
  const tabStopRendered =
    !!position &&
    layout.virtualRows.some(
      (item) => layout.rows[item.index]?.id === position.cell.row.id
    ) &&
    layout.virtualColumns.some(
      (item) => layout.columns[item.index]?.id === position.cell.column.id
    )

  useLayoutEffect(() => {
    focus.attach(scrollRef.current)
    focus.setTabStop(tabStop)
  }, [focus, tabStop])

  const scrollIntoView = (target: AnyPosition) => {
    const rowId = target.cell.row.id
    const rowIndex =
      layout.rows[target.rowIndex]?.id === rowId
        ? target.rowIndex
        : layout.rows.findIndex((row) => row.id === rowId)
    const columnIndex = layout.columns.findIndex(
      (column) => column.id === target.cell.column.id
    )
    if (rowIndex >= 0) layout.rowVirtualizer.scrollToIndex(rowIndex)
    if (columnIndex >= 0) layout.columnVirtualizer.scrollToIndex(columnIndex)
  }

  const pageSize = () => {
    const element = scrollRef.current
    const size = layout.rowVirtualizer.options.estimateSize(0)
    if (!element || size <= 0) return undefined
    const header = layout.headerHeight * layout.headerRowCount
    return Math.floor((element.clientHeight - header) / size)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const target = event.target as HTMLElement
    if (target !== scrollRef.current && target.getAttribute("role") !== "gridcell") {
      return
    }
    const move = anyGrid.getFocusMoveForKey(event)
    if (!move) return
    const next = anyGrid.moveFocus(move, { pageSize: pageSize() }) as
      | AnyPosition
      | undefined
    if (!next) {
      if (move !== "next" && move !== "previous") event.preventDefault()
      return
    }
    event.preventDefault()
    focus.setActive(true)
    scrollIntoView(next)
  }

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event)
    if (event.target !== scrollRef.current) {
      focus.setActive(true)
      if (position && event.target.getAttribute("tabindex") === "0") {
        scrollIntoView(position)
      }
      return
    }
    if (focus.isParking() || pointerDown.current || !position) return
    focus.setActive(true)
    scrollIntoView(position)
    scrollRef.current
      ?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
      ?.focus({ preventScroll: true })
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    onBlur?.(event)
    if (!scrollRef.current?.contains(event.relatedTarget)) {
      focus.setActive(false)
    }
  }

  return (
    <GridContext value={anyGrid}>
      <LayoutContext value={layout as unknown as DataGridVirtualizer<RowData>}>
        <FocusContext value={focus}>
          <div
            ref={scrollRef}
            role="grid"
            aria-rowcount={layout.headerRowCount + layout.rows.length}
            aria-colcount={layout.columns.length}
            tabIndex={tabStopRendered ? -1 : 0}
            data-slot="data-grid"
            className={cn(
              "isolate rounded-lg border border-border bg-background text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              className
            )}
            style={{ position: "relative", overflow: "auto", ...style }}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
              pointerDown.current = true
              onMouseDown?.(event)
            }}
            onMouseUp={(event: MouseEvent<HTMLDivElement>) => {
              pointerDown.current = false
              onMouseUp?.(event)
            }}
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
        </FocusContext>
      </LayoutContext>
    </GridContext>
  )
}
