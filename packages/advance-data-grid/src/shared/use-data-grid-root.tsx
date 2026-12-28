"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react"
import { flushSync } from "react-dom"

import type { DataGridInstance } from "@/headless/features"
import {
  getInheritedLookContext,
  inheritedLook,
} from "@/headless/grid-properties-feature"
import { getGridRowModel } from "@/headless/grid-row-model"
import { isRowNavigation } from "@/headless/row-navigation-feature"
import {
  useDataGridVirtualizer,
  type DataGridRowHeight,
  type DataGridVirtualizer,
} from "@/headless/use-data-grid-virtualizer"
import { trackCellDrag } from "@/shared/data-grid-cell-drag"
import {
  CellMenuController,
  CellMenuControllerContext,
} from "@/shared/data-grid-cell-menu-controller"
import {
  ColumnMenuController,
  ColumnMenuControllerContext,
} from "@/shared/data-grid-column-menu-controller"
import {
  GridContext,
  LayoutContext,
  PropertyDefaultsContext,
  RowLookContext,
  BorderedContext,
  StripesContext,
  useLayoutContext,
  type AnyDataGrid,
  type DataGridStripes,
} from "@/shared/data-grid-context"
import { DataGridDndContext, type DragPreview } from "@/shared/data-grid-dnd"
import { FocusContext, GridFocus } from "@/shared/data-grid-focus"
import { handleGridKeyDown, isCellKeyTarget } from "@/shared/data-grid-keyboard"
import { DataGridSortAnnouncer } from "@/shared/data-grid-sort-announcer"
import { DataGridValidationAnnouncer } from "@/shared/data-grid-validation-announcer"
import { emptyMessage } from "@/shared/empty-state"
import { focusGuardSlot } from "@/shared/tabbable"
import { useKeyboardFill } from "@/shared/use-keyboard-fill"
import { useRememberedScroll } from "@/shared/use-remembered-scroll"
import { inDetailRow, useGridFocus } from "@/shared/use-grid-focus"
import { useMergedRef } from "@/lib/use-merged-ref"

// "medium" is the UI's own size
const fontSizes = { small: 12, medium: undefined, large: 16 }

// the row's Save and Cancel buttons, and the host's own
const keepsRowEditing =
  '[data-slot="data-grid-row-edit-actions"], [data-keep-row-editing]'

function isScrollbar(event: globalThis.MouseEvent, target: Element) {
  const rect = target.getBoundingClientRect()
  const x = event.clientX - rect.left - target.clientLeft
  const y = event.clientY - rect.top - target.clientTop
  return (
    target.clientWidth > 0 &&
    (x < 0 || y < 0 || x > target.clientWidth || y > target.clientHeight) &&
    (target.scrollWidth > target.clientWidth ||
      target.scrollHeight > target.clientHeight)
  )
}

export interface DataGridRootOptions<TData extends RowData> extends Pick<
  ComponentProps<"div">,
  | "ref"
  | "style"
  | "onKeyDown"
  | "onFocus"
  | "onBlur"
  | "onMouseDown"
  | "onMouseUp"
  | "onContextMenu"
> {
  grid: DataGridInstance<TData, unknown>
  rowHeight?: DataGridRowHeight<TData>
  estimatedRowHeight?: number
  estimatedDetailRowHeight?: number
  headerHeight?: number
}

/** The Grid's scroll area: layout, focus, keyboard, clipboard and menus. Pass `context` to `DataGridRootContext`. */
export function useDataGridRoot<TData extends RowData>({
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
}: DataGridRootOptions<TData>) {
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
  const { wrapText, fontSize = "medium" } = grid.options
  const properties = usePropertiesInUse(grid as unknown as AnyDataGrid)
  const layout = useDataGridVirtualizer(grid, {
    getScrollElement: () => scrollRef.current,
    // a user who wraps the text needs rows that grow, whatever their height was
    rowHeight:
      properties.wrapText || (wrapText && rowHeight === undefined)
        ? "auto"
        : rowHeight,
    estimatedRowHeight,
    estimatedDetailRowHeight,
    headerHeight,
    // the editing row stays rendered so its Cell Editor survives scrolling
    keepRowId: draggedRowId ?? editingRowId ?? editingCell?.rowId,
  })

  // Row Editing Mode: a press outside the row saves it
  const pressOutside = (event: globalThis.MouseEvent) => {
    const target = event.target
    const root = scrollRef.current
    if (!(target instanceof Element) || !root || focus.isInside(event)) return
    if (target.closest(keepsRowEditing)) return
    const pressed = target.closest<HTMLElement>('[data-slot="data-grid-cell"]')
    if (
      pressed &&
      root.contains(pressed) &&
      pressed.dataset.rowId === editingRowId
    ) {
      return
    }
    if (isScrollbar(event, target)) return
    flushSync(() => focus.commitEditors())
    grid.saveRowEdit()
  }
  const pressOutsideRef = useRef(pressOutside)
  useLayoutEffect(() => {
    pressOutsideRef.current = pressOutside
  })
  const editingRow = editingRowId !== undefined
  useEffect(() => {
    if (!editingRow) return
    const listener = (event: globalThis.MouseEvent) =>
      pressOutsideRef.current(event)
    document.addEventListener("mousedown", listener)
    return () => document.removeEventListener("mousedown", listener)
  }, [editingRow])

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

  const moveFill = useKeyboardFill(anyGrid, gridFocus.showCell)

  // after useGridFocus, which scrolls a new page to its top
  useRememberedScroll(
    anyGrid,
    layout as unknown as DataGridVirtualizer<RowData>,
    scrollRef
  )

  // Ctrl/Cmd+C, X and V fire at the page, not the focused cell: listen there while the Grid has focus.
  const handleClipboard = (event: ClipboardEvent) => {
    const root = scrollRef.current
    const active = document.activeElement
    if (!root || !event.clipboardData || !(active instanceof HTMLElement))
      return
    if (!root.contains(active) || inDetailRow(root, active)) return
    if (active !== root && !isCellKeyTarget(active)) return
    if (isRowNavigation(anyGrid)) {
      // rows aren't edited, and text the user selected is what they want to copy
      const selection = document.getSelection()
      if (event.type !== "copy" || (selection && !selection.isCollapsed)) return
    }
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
      moveFill,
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

  const rootProps = {
    ref: rootRef,
    role:
      anyGrid.getIsTreeData() || anyGrid.getIsRowGrouping()
        ? "treegrid"
        : "grid",
    dir: anyGrid.getDirection(),
    "aria-rowcount": rowCount,
    "aria-busy": layout.loading || undefined,
    "aria-colcount": layout.columns.length,
    "aria-multiselectable":
      anyGrid.options.enableRowSelection &&
      anyGrid.options.enableMultiRowSelection !== false
        ? true
        : undefined,
    "aria-describedby": layout.columns.some((column) => column.getCanReorder())
      ? dndId
      : undefined,
    tabIndex: 0,
    "data-slot": "data-grid",
    "data-density": anyGrid.getDensity(),
    style: {
      position: "relative",
      overflow: "auto",
      fontSize: fontSizes[fontSize],
      "--data-grid-cell-padding-inline": `${density.cellPaddingInline}px`,
      ...style,
    } as CSSProperties,
    onKeyDown: handleKeyDown,
    onFocus: handleFocus,
    onBlur: handleBlur,
    onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
      pointerDown.current = true
      focus.setEnteredRow(undefined)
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
          getStuckHeight: () => layoutRef.current.getStuckGroupsHeight(),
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
    },
    onContextMenu: handleContextMenu,
    onMouseUp: (event: MouseEvent<HTMLDivElement>) => {
      pointerDown.current = false
      onMouseUp?.(event)
    },
  }

  return {
    rootProps,
    contentStyle: {
      position: "relative",
      width: layout.totalWidth,
      minWidth: "100%",
      height: layout.totalHeight,
    } satisfies CSSProperties,
    canFind: anyGrid.getCanFind(),
    context: {
      grid: anyGrid,
      layout: layout as unknown as DataGridVirtualizer<RowData>,
      focus,
      columnMenu,
      cellMenu,
      getElement: () => scrollRef.current,
      dndId,
      setDraggedRowId,
      status: layout.loading
        ? anyGrid.getText().loadingRows
        : emptyReason
          ? emptyMessage(anyGrid, emptyReason)
          : "",
    },
  }
}

/** The user's choices for a Grid, on top of those for the Grid whose Detail Row holds it. */
function usePropertiesInUse(grid: AnyDataGrid) {
  const inherited = useContext(getInheritedLookContext())
  const own = grid.getProperties()
  return useMemo(() => ({ ...inherited, ...own }), [inherited, own])
}

type RootContext = ReturnType<typeof useDataGridRoot>["context"]

/** Gives the Grid's parts its state, and announces changes to screen readers. */
export function DataGridRootContext({
  context,
  animate,
  striped,
  bordered,
  DragPreview,
  children,
}: {
  context: RootContext
  animate?: boolean
  striped?: DataGridStripes
  bordered?: boolean
  DragPreview: ComponentType<{ preview: DragPreview }>
  children: ReactNode
}) {
  const { grid, layout, focus, dndId, setDraggedRowId, status, getElement } =
    context
  const parent = useContext(PropertyDefaultsContext)
  const properties = usePropertiesInUse(grid)
  const defaults = {
    ...(parent?.grid === grid ? parent : undefined),
    grid,
    animate,
    striped,
    bordered,
    getElement,
  }
  // a saved view takes its place at once
  const waiting = grid.getIsWaitingForViews() || grid.getIsWaitingForState()
  return (
    <GridContext.Provider value={grid}>
      <LayoutContext.Provider value={layout}>
        <FocusContext.Provider value={focus}>
          <DataGridDndContext
            id={dndId}
            grid={grid}
            animate={waiting ? false : (properties.animate ?? animate)}
            onRowDragChange={setDraggedRowId}
            Preview={DragPreview}
          >
            <PropertyDefaultsContext.Provider value={defaults}>
              {children}
            </PropertyDefaultsContext.Provider>
            <div
              aria-live="polite"
              aria-atomic
              data-slot="data-grid-status"
              style={visuallyHidden}
            >
              {status}
            </div>
            <DataGridSortAnnouncer grid={grid} />
            <DataGridValidationAnnouncer grid={grid} />
          </DataGridDndContext>
        </FocusContext.Provider>
      </LayoutContext.Provider>
    </GridContext.Provider>
  )
}

/** Goes right after the scroll area: Tab leaves from here and Shift+Tab comes in here, past the open Detail Rows. */
export function DataGridFocusGuard() {
  const layout = useLayoutContext("DataGridFocusGuard")
  const focus = useContext(FocusContext)
  if (layout.detailRowCount === 0) return null
  return (
    <span
      tabIndex={0}
      data-slot={focusGuardSlot}
      style={{ ...visuallyHidden, position: "fixed" }}
      onFocus={() => {
        if (!focus?.getIsHoldingFocus()) focus?.focusRoot()
      }}
    />
  )
}

/** Context for the header and body only: the menus, stripes and cell borders. */
export function DataGridContentContext({
  context: { grid, columnMenu, cellMenu },
  striped,
  bordered = false,
  children,
}: {
  context: RootContext
  striped: DataGridStripes | undefined
  bordered: boolean | undefined
  children: ReactNode
}) {
  const properties = usePropertiesInUse(grid)
  const InheritedLook = getInheritedLookContext()
  const passedOn = useMemo(() => inheritedLook(properties), [properties])
  const stripes = properties.striped ?? striped
  const { wrapText, editorIcons, highlightRow, navigationMode } = grid.options
  const opensRows = grid.options.onRowActivate !== undefined
  const look = useMemo(
    () => ({ wrapText, editorIcons, highlightRow, navigationMode, opensRows }),
    [wrapText, editorIcons, highlightRow, navigationMode, opensRows]
  )
  return (
    <ColumnMenuControllerContext.Provider value={columnMenu}>
      <CellMenuControllerContext.Provider value={cellMenu}>
        <StripesContext.Provider value={stripes || undefined}>
          <BorderedContext.Provider value={properties.bordered ?? bordered}>
            <RowLookContext.Provider value={look}>
              <InheritedLook.Provider value={passedOn}>
                {children}
              </InheritedLook.Provider>
            </RowLookContext.Provider>
          </BorderedContext.Provider>
        </StripesContext.Provider>
      </CellMenuControllerContext.Provider>
    </ColumnMenuControllerContext.Provider>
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
