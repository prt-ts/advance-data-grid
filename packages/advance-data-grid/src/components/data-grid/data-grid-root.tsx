"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import { getGridRowModel } from "@/headless/grid-row-model"
import type {
  DataGridRowHeight,
  DataGridVirtualizer,
} from "@/headless/use-data-grid-virtualizer"
import { useDataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  GridContext,
  LayoutContext,
  ResizableAsideContext,
  StripesContext,
  type AnyDataGrid,
  type DataGridStripes,
} from "@/components/data-grid/data-grid-context"
import {
  ColumnMenuController,
  ColumnMenuControllerContext,
} from "@/components/data-grid/data-grid-column-menu-controller"
import {
  CellMenuController,
  CellMenuControllerContext,
} from "@/components/data-grid/data-grid-cell-menu"
import { DataGridDndContext } from "@/components/data-grid/data-grid-dnd"
import { DataGridFind } from "@/components/data-grid/data-grid-find"
import { emptyMessage } from "@/components/data-grid/data-grid-empty-state"
import { FocusContext, GridFocus } from "@/components/data-grid/data-grid-focus"
import { trackCellDrag } from "@/components/data-grid/data-grid-cell-drag"
import { DataGridSortAnnouncer } from "@/components/data-grid/data-grid-sort-announcer"
import { DataGridValidationAnnouncer } from "@/components/data-grid/data-grid-validation-announcer"
import { ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import {
  handleGridKeyDown,
  isCellKeyTarget,
} from "@/components/data-grid/data-grid-keyboard"
import {
  inDetailRow,
  useGridFocus,
} from "@/components/data-grid/use-grid-focus"
import { cn } from "@/lib/utils"
import { useMergedRef } from "@/lib/use-merged-ref"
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
  const scrollRef = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRef(ref, scrollRef)
  const pointerDown = useRef(false)
  const [focus] = useState(() => new GridFocus())
  const dndId = useId()
  const [columnMenu] = useState(() => new ColumnMenuController(scrollRef))
  const [cellMenu] = useState(() => new CellMenuController(scrollRef))
  const canOpenCellMenu = () =>
    cellMenu.hasMenu() && anyGrid.options.enableCellMenu !== false
  const [draggedRowId, setDraggedRowId] = useState<string | null>(null)
  const editingAtom = (grid as unknown as AnyDataGrid).atoms.editingCell
  const editingCell = useSyncExternalStore(
    (listener) => {
      const subscription = editingAtom.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => editingAtom.get(),
    () => editingAtom.get()
  )
  const editingRowAtom = (grid as unknown as AnyDataGrid).atoms.editingRow
  const editingRowId = useSyncExternalStore(
    (listener) => {
      const subscription = editingRowAtom.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => editingRowAtom.get()?.rowId,
    () => editingRowAtom.get()?.rowId
  )
  const layout = useDataGridVirtualizer(grid, {
    getScrollElement: () => scrollRef.current,
    rowHeight,
    estimatedRowHeight,
    estimatedDetailRowHeight,
    headerHeight,
    // the editing row stays rendered so its Cell Editor survives scrolling
    keepRowId: draggedRowId ?? editingRowId ?? editingCell?.rowId,
  })

  const layoutRef = useRef(layout)
  useLayoutEffect(() => {
    layoutRef.current = layout
  })

  const emptyReason = grid.getEmptyReason()
  const rowCount =
    layout.loading || !getGridRowModel(grid).getIsRowCountKnown()
      ? -1
      : layout.headerRowCount +
        (emptyReason
          ? 1
          : layout.topRows.length +
            layout.rows.length +
            layout.detailRowCount +
            layout.bottomRows.length +
            (layout.grandTotal ? 1 : 0))
  const density = grid.getDensityMetrics()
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
  const gridFocus = useGridFocus(
    anyGrid,
    layout as unknown as DataGridVirtualizer<RowData>,
    scrollRef,
    focus
  )

  // Ctrl/Cmd+C, X and V fire at the page, not the focused cell: listen there while the Grid has focus.
  const handleClipboard = (event: ClipboardEvent) => {
    const root = scrollRef.current
    const active = document.activeElement
    if (!root || !event.clipboardData || !(active instanceof HTMLElement))
      return
    if (!root.contains(active) || inDetailRow(root, active)) return
    if (active !== root && !isCellKeyTarget(active)) return
    if (event.type === "paste") {
      event.preventDefault()
      const result = anyGrid.pasteText(
        event.clipboardData.getData("text/plain")
      )
      if (result.transaction) gridFocus.reveal()
      return
    }
    const data =
      event.type === "cut" ? anyGrid.cutCellRange() : anyGrid.copyCellRange()
    if (!data) return
    event.preventDefault()
    event.clipboardData.setData("text/plain", data.text)
    event.clipboardData.setData("text/html", data.html)
  }
  const clipboardRef = useRef(handleClipboard)
  useLayoutEffect(() => {
    clipboardRef.current = handleClipboard
  })
  useEffect(() => {
    const listener = (event: ClipboardEvent) => clipboardRef.current(event)
    for (const type of ["copy", "cut", "paste"] as const) {
      document.addEventListener(type, listener)
    }
    return () => {
      for (const type of ["copy", "cut", "paste"] as const) {
        document.removeEventListener(type, listener)
      }
    }
  }, [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    handleGridKeyDown(event, {
      grid: anyGrid,
      layout: layout as unknown as DataGridVirtualizer<RowData>,
      root: scrollRef.current,
      focus: gridFocus,
      cellMenu,
      canOpenCellMenu: canOpenCellMenu(),
    })
  }

  const handleContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    onContextMenu?.(event)
    const root = scrollRef.current
    const target = event.target as HTMLElement
    if (event.defaultPrevented || !root?.contains(target)) return
    const node = target.closest<HTMLElement>('[data-slot="data-grid-cell"]')
    if (!node || !root.contains(node) || inDetailRow(root, node)) return
    if (node.hasAttribute("data-editing") || !canOpenCellMenu()) return
    const rowId = node.dataset.rowId
    const columnId = node.dataset.columnId
    if (rowId === undefined || columnId === undefined) return
    event.preventDefault()
    if (cellMenu.isOpenFor(rowId, columnId) && event.button !== 2) return
    // a right-click outside the Cell Range moves focus to that cell
    if (node.getAttribute("aria-selected") !== "true") {
      gridFocus.focusCell(rowId, columnId, node)
    }
    const rect = node.getBoundingClientRect()
    const fromPointer = event.button === 2
    cellMenu.open(rowId, columnId, {
      offset: fromPointer
        ? { x: event.clientX - rect.left, y: event.clientY - rect.top }
        : undefined,
      keyboard: !fromPointer,
    })
  }

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event)
    gridFocus.handleFocus(event.target, pointerDown.current)
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    onBlur?.(event)
    gridFocus.handleBlur(event.relatedTarget)
  }

  const scrollArea = (
    <div
      ref={rootRef}
      role={
        anyGrid.getIsTreeData() || anyGrid.getIsRowGrouping()
          ? "treegrid"
          : "grid"
      }
      dir={anyGrid.getDirection()}
      aria-rowcount={rowCount}
      aria-busy={layout.loading || undefined}
      aria-colcount={layout.columns.length}
      aria-multiselectable={
        anyGrid.options.enableRowSelection &&
        anyGrid.options.enableMultiRowSelection !== false
          ? true
          : undefined
      }
      aria-describedby={
        layout.columns.some((column) => column.getCanReorder())
          ? dndId
          : undefined
      }
      tabIndex={gridFocus.isRendered ? -1 : 0}
      data-slot="data-grid"
      data-density={anyGrid.getDensity()}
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
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        pointerDown.current = true
        onMouseDown?.(event)
        // a right-press inside the Cell Range keeps focus, so the range stays
        if (
          event.button === 2 &&
          (event.target as Element)
            .closest('[data-slot="data-grid-cell"]')
            ?.getAttribute("aria-selected") === "true"
        ) {
          event.preventDefault()
        }
        if (anyGrid.getIsSelectingCellRange()) {
          trackCellDrag(event.currentTarget, {
            getInsets: () => layoutRef.current.insets,
            rtl: anyGrid.getDirection() === "rtl",
            onCell: ({ rowId, columnId }, scrolled) => {
              // the cells extend the range themselves as the pointer enters them
              if (!scrolled) return
              anyGrid
                .getRow(rowId, true)
                .getAllCellsByColumnId()
                [columnId]?.getSelectionExtendHandler()(undefined)
            },
            onEnd: () => {
              pointerDown.current = false
            },
          })
        }
      }}
      onContextMenu={handleContextMenu}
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
          minWidth: "100%",
          height: layout.totalHeight,
        }}
      >
        <ColumnMenuControllerContext.Provider value={columnMenu}>
          <CellMenuControllerContext.Provider value={cellMenu}>
            <StripesContext.Provider value={striped}>
              {children}
            </StripesContext.Provider>
          </CellMenuControllerContext.Provider>
        </ColumnMenuControllerContext.Provider>
      </div>
    </div>
  )

  return (
    <GridContext.Provider value={anyGrid}>
      <LayoutContext.Provider
        value={layout as unknown as DataGridVirtualizer<RowData>}
      >
        <FocusContext.Provider value={focus}>
          <DataGridDndContext
            id={dndId}
            grid={anyGrid}
            animate={animate}
            onRowDragChange={setDraggedRowId}
          >
            {toolbar}
            {find === undefined && anyGrid.getCanFind() ? (
              <DataGridFind />
            ) : (
              find
            )}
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
            <div
              aria-live="polite"
              aria-atomic
              data-slot="data-grid-status"
              style={visuallyHidden}
            >
              {layout.loading
                ? anyGrid.getText().loadingRows
                : emptyReason
                  ? emptyMessage(anyGrid, emptyReason)
                  : ""}
            </div>
            <DataGridSortAnnouncer grid={anyGrid} />
            <DataGridValidationAnnouncer grid={anyGrid} />
          </DataGridDndContext>
        </FocusContext.Provider>
      </LayoutContext.Provider>
    </GridContext.Provider>
  )
})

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
