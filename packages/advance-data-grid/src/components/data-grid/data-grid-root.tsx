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

import type { DataGridFeatures, DataGridInstance } from "@/headless/features"
import type { FocusPosition } from "@/headless/keyboard-navigation-feature"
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
import { startCellRangeAutoScroll } from "@/components/data-grid/data-grid-cell-range"
import {
  getToggleCellEditor,
  toggleCellValue,
} from "@/components/data-grid/data-grid-cell-editors"
import { rowSelectionColumnId } from "@/components/data-grid/data-grid-row-selection"
import { rowDragColumnId } from "@/components/data-grid/data-grid-row-drag"
import { DataGridSortAnnouncer } from "@/components/data-grid/data-grid-sort-announcer"
import { DataGridValidationAnnouncer } from "@/components/data-grid/data-grid-validation-announcer"
import { ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { cn } from "@/lib/utils"

export interface DataGridRootProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "role"
> {
  grid: DataGridInstance<TData, unknown>
  rowHeight?: DataGridRowHeight<TData>
  estimatedRowHeight?: number
  estimatedDetailRowHeight?: number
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

type AnyPosition = FocusPosition<DataGridFeatures, RowData>

// Detail Rows (and any nested Grid in them) keep their own keys and focus.
const inDetailRow = (root: Element | null, target: Element) => {
  const detail = target.closest('[data-slot="data-grid-detail-row"]')
  return !!detail && !!root?.contains(detail)
}

// The cell itself or a control in it; editable fields keep their own keys.
function isCellKeyTarget(target: HTMLElement) {
  if (target.getAttribute("role") === "gridcell") return true
  if (!target.closest('[role="gridcell"]')) return false
  return !target.matches("input, textarea, select, [contenteditable]")
}

const isCellMenuKey = (event: KeyboardEvent) =>
  event.key === "ContextMenu" ||
  (event.key === "F10" && event.shiftKey && !event.ctrlKey && !event.altKey)

const isExpanderCell = (cell: AnyPosition["cell"]) =>
  cell.getIsTreeCell() || cell.getIsDetailToggleCell()

// Enter and F2 edit the value; a printable character replaces it. `undefined`: the key doesn't start an edit.
function editStartKey(event: KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined
  if (event.nativeEvent.isComposing) return undefined
  if (event.key === "Enter" || event.key === "F2") {
    return event.shiftKey ? undefined : ""
  }
  if (event.key.length !== 1) return undefined
  // Shift+Space belongs to Cell Ranges.
  if (event.key === " " && event.shiftKey) return undefined
  return event.key
}

export function DataGridRoot<TData extends RowData>({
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
  ...props
}: DataGridRootProps<TData>) {
  const scrollRef = useRef<HTMLDivElement>(null)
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
  const rangeInsets = () => {
    const current = layoutRef.current
    return {
      top:
        current.headerHeight * current.headerRowCount +
        current.topLayout.height,
      bottom: current.bottomLayout.height,
      start: current.startWidth,
      end: current.endWidth,
    }
  }

  const emptyReason = grid.getEmptyReason()
  const rowCount =
    layout.loading ||
    (grid.getIsServerRowModel() && grid.getServerTotalRowCount() === undefined)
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
  const position = anyGrid.getFocusPosition() as AnyPosition | undefined
  const tabStop = position?.cell.id
  const isPinnedRow = (rowId: string) =>
    layout.topRows.some((row) => row.id === rowId) ||
    layout.bottomRows.some((row) => row.id === rowId)
  const tabStopRendered =
    !!position &&
    !layout.loading &&
    (isPinnedRow(position.cell.row.id) ||
      layout.virtualRows.some(
        (item) => layout.rows[item.index]?.id === position.cell.row.id
      )) &&
    layout.virtualColumns.some(
      (item) => layout.columns[item.index]?.id === position.cell.column.id
    )

  useLayoutEffect(() => {
    focus.attach(scrollRef.current)
    focus.setTabStopCellId(tabStop)
  }, [focus, tabStop])

  // A row with an open Detail Row is laid out as one tall item; the row alone being in view is enough.
  const isAboveDetailInView = (index: number) => {
    const element = scrollRef.current
    const item = layout.rowVirtualizer.measurementsCache[index]
    const height = layout.getRowHeight(index)
    if (!element || !item || !layout.rows[index]?.getIsDetailRowOpen()) {
      return false
    }
    const { top, bottom } = rangeInsets()
    return (
      item.start >= element.scrollTop + top &&
      item.start + height <= element.scrollTop + element.clientHeight - bottom
    )
  }

  const scrollIntoView = (target: AnyPosition) => {
    const rowId = target.cell.row.id
    // Pinned rows and the sticky editing row are always on screen.
    const centerIndex = target.rowIndex - layout.topRows.length
    const rowIndex =
      layout.rows[centerIndex]?.id === rowId
        ? centerIndex
        : isPinnedRow(rowId)
          ? -1
          : layout.rows.findIndex((row) => row?.id === rowId)
    const columnIndex = columnIndexOf(target.cell.column.id)
    if (
      rowIndex >= 0 &&
      rowId !== layout.stickyRowId &&
      !isAboveDetailInView(rowIndex)
    ) {
      layout.rowVirtualizer.scrollToIndex(rowIndex)
    }
    if (columnIndex >= 0) layout.scrollToColumn(columnIndex)
  }

  // a Server Row Model's rows not loaded yet are holes: stop at the first one and load it
  const waitForServerRow = (from: AnyPosition, move: string) => {
    if (!anyGrid.getIsServerRowModel()) return false
    const step =
      move === "down"
        ? 1
        : move === "up"
          ? -1
          : move === "pageDown"
            ? (pageSize() ?? 10)
            : move === "pageUp"
              ? -(pageSize() ?? 10)
              : 0
    if (!step) return false
    const rowId = from.cell.row.id
    const start = layout.rows.findIndex((row) => row?.id === rowId)
    if (start < 0) return false
    const end = Math.min(layout.rows.length - 1, Math.max(0, start + step))
    for (let i = start; i !== end;) {
      i += Math.sign(step)
      if (layout.rows[i] === undefined) {
        layout.rowVirtualizer.scrollToIndex(i)
        return true
      }
    }
    return false
  }

  const pageSize = () => {
    const element = scrollRef.current
    const size = layout.rowVirtualizer.options.estimateSize(0)
    if (!element || size <= 0) return undefined
    const fixed =
      layout.headerHeight * layout.headerRowCount +
      layout.topLayout.height +
      layout.bottomLayout.height
    return Math.max(1, Math.floor((element.clientHeight - fixed) / size))
  }

  const columnIndexOf = (columnId: string) =>
    layout.columns.findIndex((column) => column.id === columnId)

  // The header over leaf column `index` in header row `level`; a shallow leaf's header sits in a lower row.
  const headerAt = (level: number, index: number, orBelow: boolean) => {
    const root = scrollRef.current
    if (!root) return null
    for (let row = level; row <= layout.headerRowCount; row++) {
      const headers = root.querySelectorAll<HTMLElement>(
        `[role="row"][aria-rowindex="${row}"] [role="columnheader"]`
      )
      for (const header of headers) {
        const start = Number(header.getAttribute("aria-colindex")) - 1
        const span = Number(header.getAttribute("aria-colspan") ?? 1)
        if (index >= start && index < start + span) return header
      }
      if (!orBelow) return null
    }
    return null
  }

  const focusHeader = (index: number, level = layout.headerRowCount) => {
    if (!layout.columns[index]) return
    focus.setActive(false)
    focus.requestHeader({ level, index })
    layout.scrollToColumn(index)
    focusRequestedHeader()
  }

  const focusRequestedHeader = () => {
    const request = focus.takeHeader()
    if (!request) return
    const header = headerAt(request.level, request.index, true)
    if (!header) {
      focus.requestHeader(request)
      return
    }
    header.focus({ preventScroll: true })
  }

  useLayoutEffect(focusRequestedHeader)

  const handleHeaderKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    header: Element
  ) => {
    if (scrollRef.current?.querySelector("[data-dragging]")) return
    const index = Number(header.getAttribute("aria-colindex")) - 1
    const span = Number(header.getAttribute("aria-colspan") ?? 1)
    const level =
      Number(header.closest('[role="row"]')?.getAttribute("aria-rowindex")) ||
      layout.headerRowCount
    const isGroup = header.hasAttribute("data-column-group")
    if (event.key === "Enter" || event.key === " ") {
      if (event.target !== header) return
      if (isGroup) {
        // Collapse or expand the group; Space on a reorderable group is dnd-kit's pick-up.
        const toggle = header.querySelector<HTMLElement>(
          '[data-slot="data-grid-column-group-toggle"]'
        )
        if (!toggle) return
        event.preventDefault()
        toggle.click()
        // The group's header is drawn again over its new columns: focus it after the render.
        focus.requestHeader({ level, index })
        return
      }
      // Sort with the key's modifiers (Shift/Ctrl/Cmd add columns).
      const column = layout.columns[index]
      const sort = column?.getCanSort()
        ? column.getToggleSortingHandler()
        : undefined
      if (sort) {
        event.preventDefault()
        sort(event)
      } else if (column?.id === rowSelectionColumnId) {
        event.preventDefault()
        const checkbox = header.querySelector<HTMLElement>("[data-select-all]")
        if (checkbox) checkbox.click()
        else anyGrid.toggleRowSelectAll()
      }
      return
    }
    if (event.altKey && event.key === "ArrowDown") {
      // Header controls stay out of the tab order; Alt+ArrowDown opens the filter.
      const filter = header.querySelector<HTMLElement>(
        '[data-slot="data-grid-header-filter"]'
      )
      if (!filter) return
      event.preventDefault()
      filter.click()
      return
    }
    if (
      event.altKey &&
      !isGroup &&
      (event.key === "ArrowLeft" || event.key === "ArrowRight")
    ) {
      // Alt+ArrowLeft/Right resizes the focused column, mirrored in RTL
      const column = layout.columns[index]
      if (!column?.getCanResize()) return
      event.preventDefault()
      const wider =
        (event.key === "ArrowRight") === (anyGrid.getDirection() !== "rtl")
      const { minSize = 20, maxSize = Number.MAX_SAFE_INTEGER } =
        column.columnDef
      const size = column.getSize() + (wider ? 10 : -10)
      anyGrid.holdColumnsBefore(column.id)
      anyGrid.setColumnSizing((previous) => ({
        ...previous,
        [column.id]: Math.min(maxSize, Math.max(minSize, size)),
      }))
      return
    }
    const move = anyGrid.getFocusMoveForKey(event)
    const last = layout.columns.length - 1
    const target =
      move === "left"
        ? index - 1
        : move === "right"
          ? index + span
          : move === "rowStart" || move === "dataLeft"
            ? 0
            : move === "rowEnd" || move === "dataRight"
              ? last
              : undefined
    if (target !== undefined) {
      event.preventDefault()
      focusHeader(Math.min(last, Math.max(0, target)), level)
      return
    }
    if (move === "up") {
      event.preventDefault()
      for (let row = level - 1; row >= 1; row--) {
        if (headerAt(row, index, false)) return focusHeader(index, row)
      }
      return
    }
    if (move !== "down") return
    event.preventDefault()
    if (level < layout.headerRowCount) {
      focusHeader(index, level + 1)
      return
    }
    const row = layout.topRows[0] ?? layout.rows[0]
    const column = layout.columns[index]
    if (!row || !column) return
    focus.setActive(true)
    if (position?.cell.id !== row.getAllCellsByColumnId()[column.id]?.id) {
      anyGrid.setFocusedCell(row.id, column.id)
    }
    if (!layout.topRows[0]) layout.rowVirtualizer.scrollToIndex(0)
    layout.scrollToColumn(index)
    scrollRef.current
      ?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
      ?.focus({ preventScroll: true })
  }

  const focusCellElement = () =>
    scrollRef.current?.querySelector('[role="gridcell"][tabindex="0"]')

  useLayoutEffect(() => {
    focus.setNavigator((move) => {
      const next = anyGrid.moveFocus(move, { pageSize: pageSize() }) as
        AnyPosition | undefined
      if (!next) return
      focus.setActive(true)
      scrollIntoView(next)
    })
    focus.setRevealer(() => {
      const focused = anyGrid.getFocusPosition() as AnyPosition | undefined
      if (focused) scrollIntoView(focused)
    })
  })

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
      const focused = anyGrid.getFocusPosition() as AnyPosition | undefined
      if (result.transaction && focused) scrollIntoView(focused)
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
    // Portalled popups (header filter) bubble here through the React tree.
    if (!scrollRef.current?.contains(event.target as Node)) return
    // dnd-kit owns the keys while a header or row is being dragged
    if (scrollRef.current.querySelector("[data-dragging]")) return
    const target = event.target as HTMLElement
    if (inDetailRow(scrollRef.current, target)) return
    const header = target.closest('[role="columnheader"]')
    if (header && scrollRef.current?.contains(header)) {
      handleHeaderKeyDown(event, header)
      return
    }
    if (target !== scrollRef.current && !isCellKeyTarget(target)) return
    const focusedRow = position?.cell.row
    if (event.key === " " && focusedRow && target === focusCellElement()) {
      if (position.cell.column.id === rowDragColumnId) {
        // dnd-kit starts keyboard drags from a keydown on the handle itself
        const handle = target.querySelector<HTMLButtonElement>(
          '[data-slot="data-grid-row-drag-handle"]'
        )
        event.preventDefault()
        if (!handle || handle.disabled) return
        handle.focus({ preventScroll: true })
        handle.dispatchEvent(
          new globalThis.KeyboardEvent("keydown", {
            key: " ",
            code: "Space",
            bubbles: true,
            cancelable: true,
          })
        )
        return
      }
      if (position.cell.column.id === rowSelectionColumnId) {
        event.preventDefault()
        if (focusedRow.getCanSelect()) {
          focusedRow.getToggleSelectedHandler()({
            target: { checked: !focusedRow.getIsSelected() },
            shiftKey: event.shiftKey,
          })
        }
        return
      }
      if (isExpanderCell(position.cell) && focusedRow.getCanExpand()) {
        event.preventDefault()
        focusedRow.toggleExpanded()
        return
      }
      if (!event.shiftKey && toggleCellValue(position.cell)) {
        event.preventDefault()
        return
      }
    }
    if (
      isCellMenuKey(event) &&
      position &&
      target === focusCellElement() &&
      canOpenCellMenu()
    ) {
      event.preventDefault()
      cellMenu.open(position.cell.row.id, position.cell.column.id, {
        keyboard: true,
      })
      return
    }
    if (event.key === "Escape" && anyGrid.getHasPendingCut()) {
      anyGrid.cancelCut()
      return
    }
    const fill = anyGrid.getFillDirectionForKey(event)
    if (fill) {
      // also keeps Ctrl+R from reloading the page
      event.preventDefault()
      anyGrid.fillCellRange(fill)
      return
    }
    const historyAction = anyGrid.getEditHistoryActionForKey(event)
    if (historyAction) {
      event.preventDefault()
      if (!anyGrid[historyAction]()) return
      const focused = anyGrid.getFocusPosition() as AnyPosition | undefined
      if (focused) scrollIntoView(focused)
      return
    }
    const extend = anyGrid.getCellRangeMoveForKey(event)
    if (extend) {
      event.preventDefault()
      const corner = anyGrid.extendCellRange(extend, { pageSize: pageSize() })
      if (corner) scrollIntoView(corner as AnyPosition)
      return
    }
    const startKey = editStartKey(event)
    if (
      startKey !== undefined &&
      position &&
      target === focusCellElement() &&
      !getToggleCellEditor(position.cell) &&
      position.cell.startEditing(startKey ? { startKey } : undefined)
    ) {
      event.preventDefault()
      return
    }
    const move = anyGrid.getFocusMoveForKey(event)
    if (!move) return
    const row = position?.cell.row
    if (row && isExpanderCell(position.cell)) {
      const expand =
        move === "right" && row.getCanExpand() && !row.getIsExpanded()
      if (expand || (move === "left" && row.getIsExpanded())) {
        event.preventDefault()
        row.toggleExpanded(expand)
        return
      }
    }
    if (move === "up" && position?.rowIndex === 0) {
      event.preventDefault()
      focusHeader(columnIndexOf(position.cell.column.id))
      return
    }
    if (position && waitForServerRow(position, move)) {
      event.preventDefault()
      return
    }
    const next = anyGrid.moveFocus(move, { pageSize: pageSize() }) as
      AnyPosition | undefined
    if (!next) {
      if (move !== "next" && move !== "previous") event.preventDefault()
      return
    }
    event.preventDefault()
    focus.setActive(true)
    scrollIntoView(next)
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
      anyGrid.setFocusedCell(rowId, columnId)
      focus.setActive(true)
      node.focus({ preventScroll: true })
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
    if (!scrollRef.current?.contains(event.target)) return
    if (inDetailRow(scrollRef.current, event.target)) {
      focus.setActive(false)
      return
    }
    if (event.target.closest('[role="columnheader"]')) {
      focus.setActive(false)
      return
    }
    if (event.target !== scrollRef.current) {
      focus.setActive(true)
      if (position && event.target.getAttribute("tabindex") === "0") {
        scrollIntoView(position)
      }
      return
    }
    if (focus.getIsHoldingFocus() || pointerDown.current || !position) return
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

  const scrollArea = (
    <div
      ref={scrollRef}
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
      tabIndex={tabStopRendered ? -1 : 0}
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
          startCellRangeAutoScroll(anyGrid, scrollRef, rangeInsets, () => {
            pointerDown.current = false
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
        <ColumnMenuControllerContext value={columnMenu}>
          <CellMenuControllerContext value={cellMenu}>
            <StripesContext value={striped}>{children}</StripesContext>
          </CellMenuControllerContext>
        </ColumnMenuControllerContext>
      </div>
    </div>
  )

  return (
    <GridContext value={anyGrid}>
      <LayoutContext value={layout as unknown as DataGridVirtualizer<RowData>}>
        <FocusContext value={focus}>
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
                <ResizableAsideContext value={true}>
                  {aside}
                </ResizableAsideContext>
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
        </FocusContext>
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
