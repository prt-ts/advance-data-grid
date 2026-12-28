"use client"

import { useDndContext } from "@dnd-kit/core"
import { useSortable } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useId,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react"

import type { ColumnSelectMode } from "@/headless/cell-range-feature"
import { getColumnDropUnit } from "@/headless/column-reordering-feature"
import type { GridColumn, GridHeader } from "@/headless/features"
import { isCellControl, isFromPopup } from "@/shared/cell-range"
import { columnLabel } from "@/shared/column-label"
import { pinnedColumnEdge, pinnedColumnStyle } from "@/shared/column-window"
import { useColumnMenuController } from "@/shared/data-grid-column-menu-controller"
import {
  cellPaddingInline,
  ColumnDragContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
  useCellBorder,
} from "@/shared/data-grid-context"
import {
  isColumnDrag,
  useGroupPanelPresence,
  type ColumnDragData,
} from "@/shared/data-grid-dnd"
import { FocusContext } from "@/shared/data-grid-focus"
import { isSelectColumnKey } from "@/shared/data-grid-keys"
import { useColumnGlide } from "@/shared/data-grid-motion"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { useMergedRef } from "@/lib/use-merged-ref"

export interface HeaderCellOptions<TData extends RowData> extends Pick<
  ComponentProps<"div">,
  "ref" | "style" | "onKeyDown" | "onMouseDown" | "onClick"
> {
  header: GridHeader<TData>
  /** Whether the consumer replaces the header's content. */
  hasChildren: boolean
}

/** The header of a Column Group. */
export function useColumnGroupHeaderCell<TData extends RowData>({
  header,
  hasChildren,
  style,
  onKeyDown,
  onMouseDown,
  onClick,
  ref,
}: HeaderCellOptions<TData>) {
  const columnIndex = useColumnIndex("DataGridHeaderCell")
  const labelId = useId()
  const { column } = header
  const canCollapse = column.getCanCollapseGroup()
  const collapsed = column.getIsGroupCollapsed()
  const leaves = header
    .getLeafHeaders()
    .filter((leaf) => leaf.subHeaders.length === 0)
  const first = leaves[0]?.column
  const last = leaves.at(-1)?.column
  const bordered = useCellBorder(last)
  const pinned = first?.getIsPinned() ?? false
  const edgeColumn = pinned === "end" ? first : last
  const stickyColumn = pinned === "end" ? last : first
  const canReorder = column.getCanReorder()
  const { dropPosition } = useColumnDrop(
    column as unknown as GridColumn<RowData>,
    pinned
  )
  const dragged = useContext(ColumnDragContext)?.has(column.id) === true
  const [setGlideRef, glideTransform] = useColumnGlide(column.id)
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } =
    useSortable({
      id: header.id,
      data: {
        type: "column",
        columnId: column.id,
        pinned,
      } satisfies ColumnDragData,
      disabled: { draggable: !canReorder, droppable: true },
    })
  const cellRef = useMergedRef(
    ref,
    setNodeRef,
    setActivatorNodeRef,
    setGlideRef
  )
  const selection = useHeaderSelection(column as unknown as GridColumn<RowData>)

  return {
    cellProps: {
      ref: cellRef,
      role: "columnheader",
      "aria-colindex": columnIndex + 1,
      "aria-colspan": header.colSpan,
      "aria-labelledby": hasChildren ? undefined : labelId,
      "aria-selected": selection.selected || undefined,
      tabIndex: -1,
      "data-slot": "data-grid-header-cell",
      "data-column-group": "",
      "data-dragging": isDragging || dragged || undefined,
      "data-drop-position": dropPosition,
      "data-pinned": pinned || undefined,
      "data-bordered": bordered,
      "data-pinned-edge": edgeColumn ? pinnedColumnEdge(edgeColumn) : undefined,
      style: {
        position: "relative",
        flex: "none",
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        width: header.getSize(),
        ...(stickyColumn ? pinnedColumnStyle(stickyColumn) : undefined),
        transform: glideTransform,
        ...style,
      } as CSSProperties,
      ...(canReorder ? listeners : undefined),
      onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event)
        if (isFromPopup(event) || selection.handleKeyDown(event)) return
        if (canReorder) listeners?.onKeyDown?.(event)
      },
      onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
        onMouseDown?.(event)
        selection.handleMouseDown(event)
      },
      onClick: (event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event)
        selection.handleClick(event)
      },
    },
    labelId,
    collapsed,
    toggleProps: canCollapse
      ? ({
          type: "button",
          // Out of the tab order: Enter on the focused group header toggles it.
          tabIndex: -1,
          "data-slot": "data-grid-column-group-toggle",
          "aria-expanded": !collapsed,
          "aria-label": column.table
            .getText()
            [collapsed ? "expandColumnGroup" : "collapseColumnGroup"]({
              column: columnLabel(column),
            }),
          onClick: column.getToggleGroupCollapsedHandler(),
        } as const)
      : undefined,
    dragging: isDragging || dragged,
    pinned: pinned !== false,
    selected: selection.selected,
    clickSelects: selection.clickSelects,
    dropIndicatorStyle: dropIndicatorStyle(dropPosition),
  }
}

/** The header of a column. */
export function useLeafHeaderCell<TData extends RowData>({
  header,
  hasChildren,
  style,
  onKeyDown,
  onContextMenu,
  onMouseDown,
  onClick,
  ref,
}: HeaderCellOptions<TData> & Pick<ComponentProps<"div">, "onContextMenu">) {
  const labelId = useId()
  const columnMenu = useColumnMenuController("DataGridHeaderCell")
  const menuTrigger = header.isPlaceholder
    ? "none"
    : header.column.getColumnMenuTrigger()
  const columnIndex = useColumnIndex("DataGridHeaderCell")
  const bordered = useCellBorder(header.column)
  const grid = useGridContext("DataGridHeaderCell")
  const layout = useLayoutContext("DataGridHeaderCell")
  const { column } = header
  const rowSpan = layout.columnHeaderRowCount - column.depth
  const align = column.getDataTypeDefinition().align
  const sorted = column.getIsSorted()
  const sortCount = grid.atoms.sorting.get().length
  const pinned = column.getIsPinned()
  const canReorder = column.getCanReorder()
  // a header can also be dragged to a Group Panel
  const groupPanel = useGroupPanelPresence().mounted
  const canDrag = canReorder || (groupPanel && column.getCanGroup())
  const { dropPosition, accepts } = useColumnDrop(
    column as unknown as GridColumn<RowData>,
    pinned
  )
  const dragged = useContext(ColumnDragContext)?.has(column.id) === true
  const [setGlideRef, glideTransform] = useColumnGlide(column.id)
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } =
    useSortable({
      id: column.id,
      data: {
        type: "column",
        columnId: column.id,
        pinned,
      } satisfies ColumnDragData,
      disabled: { draggable: !canDrag, droppable: !canReorder || !accepts },
    })
  const cellRef = useMergedRef(
    ref,
    setNodeRef,
    setActivatorNodeRef,
    setGlideRef
  )

  const selection = useHeaderSelection(column as unknown as GridColumn<RowData>)
  const { clickSelects } = selection
  const ownContent = !hasChildren && !header.isPlaceholder
  const hasFilter = ownContent && column.getHasFilterUI()
  const toggleSorting = column.getToggleSortingHandler()

  return {
    cellProps: {
      ref: cellRef,
      role: "columnheader",
      "aria-colindex": columnIndex + 1,
      "aria-labelledby": labelId,
      "aria-sort": sorted
        ? sorted === "asc"
          ? ("ascending" as const)
          : ("descending" as const)
        : undefined,
      "aria-description":
        sorted && sortCount > 1
          ? grid.getText().sortOrder({
              index: column.getSortIndex() + 1,
              count: sortCount,
            })
          : undefined,
      "aria-selected": selection.selected || undefined,
      tabIndex: -1,
      "data-slot": "data-grid-header-cell",
      "data-column-id": column.id,
      "data-dragging": isDragging || dragged || undefined,
      "data-drop-position": dropPosition,
      "data-pinned": pinned || undefined,
      "data-bordered": bordered,
      "data-pinned-edge": pinnedColumnEdge(column),
      "data-filtered": column.getIsFiltered() || undefined,
      style: {
        position: "relative",
        display: "flex",
        alignItems: "center",
        flex: "none",
        width: header.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...(rowSpan > 1 && {
          height: `calc(100% + ${(rowSpan - 1) * layout.headerHeight}px)`,
          marginTop: -(rowSpan - 1) * layout.headerHeight,
        }),
        ...pinnedColumnStyle(column),
        transform: glideTransform,
        ...style,
      } as CSSProperties,
      ...(canDrag ? listeners : undefined),
      onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event)
        if (isFromPopup(event) || selection.handleKeyDown(event)) return
        if (menuTrigger === "none" || !isColumnMenuKey(event, hasFilter)) {
          if (canDrag) listeners?.onKeyDown?.(event)
          return
        }
        event.preventDefault()
        event.stopPropagation()
        columnMenu.open(column.id, { keyboard: true })
      },
      onContextMenu: (event: MouseEvent<HTMLDivElement>) => {
        onContextMenu?.(event)
        if (isFromPopup(event)) return
        if (columnMenu.isOpenFor(column.id)) event.preventDefault()
        if (event.defaultPrevented) return
        if (menuTrigger !== "both" && menuTrigger !== "contextmenu") return
        event.preventDefault()
        event.stopPropagation()
        const { left } = event.currentTarget.getBoundingClientRect()
        columnMenu.open(column.id, { offsetX: event.clientX - left })
      },
      onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
        onMouseDown?.(event)
        selection.handleMouseDown(event)
      },
      onClick: (event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event)
        selection.handleClick(event)
      },
    },
    labelId,
    align,
    sorted,
    /** The column's place in a sort by several columns, from 1. */
    sortIndex: sorted && sortCount > 1 ? column.getSortIndex() + 1 : undefined,
    /** Set when the label itself sorts. */
    labelSortProps:
      column.getCanSort() && !clickSelects
        ? ({
            type: "button",
            tabIndex: -1,
            "data-slot": "data-grid-sort-button",
            onClick: toggleSorting,
            onKeyDown: (event: KeyboardEvent) => {
              // Native Enter drops Ctrl/Cmd, so sort here with the event's modifiers.
              if (event.key !== "Enter") return
              event.preventDefault()
              toggleSorting?.(event)
            },
          } as const)
        : undefined,
    /** Set when a click on the header selects its column, so sorting needs its own button. */
    sortButtonProps:
      ownContent && clickSelects && column.getCanSort()
        ? ({
            type: "button",
            tabIndex: -1,
            "aria-label": grid.getText().sortColumn,
            "data-slot": "data-grid-sort-button",
            onClick: toggleSorting,
          } as const)
        : undefined,
    hasFilter,
    hasMenuButton: menuTrigger === "both" || menuTrigger === "button",
    dragging: isDragging || dragged,
    /** Whether other headers can show through, so it needs its own background. */
    overlaps: pinned !== false || rowSpan > 1,
    selected: selection.selected,
    clickSelects,
    dropIndicatorStyle: dropIndicatorStyle(dropPosition),
  }
}

function dropIndicatorStyle(
  position: "before" | "after" | undefined
): CSSProperties | undefined {
  return (
    position && {
      position: "absolute",
      top: 0,
      bottom: 0,
      width: 2,
      [position === "after" ? "insetInlineEnd" : "insetInlineStart"]: 0,
    }
  )
}

// The header's buttons and resize handle keep their own presses.
const isHeaderControl = ({ target, currentTarget }: MouseEvent) =>
  isCellControl(target as Element, currentTarget) ||
  !!(target as Element).closest('[data-slot="data-grid-column-resize-handle"]')

/** Selecting a header's column, or a Column Group's columns, by click and by key. */
function useHeaderSelection(column: GridColumn<RowData>) {
  const grid = useGridContext("DataGridHeaderCell")
  const focus = useContext(FocusContext)
  const pressed = useRef(false)
  const isSelected = () => column.getIsSelected()
  const selected = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "cellSelection"),
    isSelected,
    isSelected
  )
  const clickSelects =
    grid.options.enableColumnSelection === true && column.getCanSelect()
  const select = (mode: ColumnSelectMode, header: HTMLElement) => {
    // selecting the only selected column again unselects it, and nothing else takes its place
    if (mode !== "extend" && column.getIsOnlySelected()) {
      column.unselect()
      header.focus({ preventScroll: true })
      return
    }
    column.select(mode)
    focus?.focusCells(column.getLeafColumns().map((leaf) => leaf.id))
  }
  return {
    selected,
    clickSelects,
    /** Returns whether the key was used up. */
    handleKeyDown: (event: KeyboardEvent) => {
      if (event.target !== event.currentTarget) return false
      if (!isSelectColumnKey(event) || !column.getCanSelect()) return false
      event.preventDefault()
      event.stopPropagation()
      select("replace", event.currentTarget as HTMLElement)
      return true
    },
    handleMouseDown: (event: MouseEvent) => {
      pressed.current = !isHeaderControl(event)
    },
    handleClick: (event: MouseEvent) => {
      // a resize that ends over the header clicks it too
      if (!clickSelects || !pressed.current || event.defaultPrevented) return
      if (isHeaderControl(event)) return
      select(
        event.shiftKey
          ? "extend"
          : event.ctrlKey || event.metaKey
            ? "toggle"
            : "replace",
        event.currentTarget as HTMLElement
      )
    },
  }
}

function useColumnDrop(
  column: GridColumn<RowData>,
  pinned: ColumnDragData["pinned"]
) {
  const grid = useGridContext("DataGridHeaderCell")
  const layout = useLayoutContext("DataGridHeaderCell")
  const { active, over } = useDndContext()
  const from = active?.data.current
  if (!active) return { accepts: true, dropPosition: undefined }
  // headers are no drop target for other drags (rows, group chips)
  if (!isColumnDrag(from)) return { accepts: false, dropPosition: undefined }
  const source = grid.getColumn(from.columnId)
  const accepts =
    from.pinned === pinned &&
    source !== undefined &&
    getColumnDropUnit(source, column) !== undefined
  const to = over?.data.current
  const target = isColumnDrag(to) ? grid.getColumn(to.columnId) : undefined
  const unit = source && target ? getColumnDropUnit(source, target) : undefined
  if (!source || unit?.id !== column.id || unit === source) {
    return { accepts, dropPosition: undefined }
  }
  const firstIndex = (of: GridColumn<RowData>) =>
    Math.min(
      ...of
        .getLeafColumns()
        .map((leaf) => layout.columns.indexOf(leaf))
        .filter((index) => index >= 0)
    )
  const dropPosition: "before" | "after" =
    firstIndex(source) < firstIndex(column) ? "after" : "before"
  return { accepts, dropPosition }
}

function isColumnMenuKey(event: KeyboardEvent, hasFilter: boolean) {
  return (
    (event.shiftKey && event.key === "F10") ||
    event.key === "ContextMenu" ||
    // Alt+ArrowDown opens the filter when the column has one (Root handles it).
    (!hasFilter && event.altKey && event.key === "ArrowDown")
  )
}
