"use client"

import { useDndContext } from "@dnd-kit/core"
import {
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import {
  useContext,
  useId,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import type { GridColumn, GridHeader } from "@/headless/features"
import type { ColumnSelectMode } from "@/headless/cell-range-feature"
import { getColumnDropUnit } from "@/headless/column-reordering-feature"
import {
  cellPaddingInline,
  ColumnDragContext,
  ColumnIndexContext,
  useColumnIndex,
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { DataGridColumnResizeHandle } from "@/components/data-grid/data-grid-column-resize-handle"
import {
  getColumnWindow,
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
  renderColumnWindow,
} from "@/components/data-grid/column-window"
import {
  columnLabel,
  isColumnDrag,
  useGroupPanelPresence,
  type ColumnDragData,
} from "@/components/data-grid/data-grid-dnd"
import { DataGridHeaderFilter } from "@/components/data-grid/data-grid-header-filter"
import { DataGridFilterRow } from "@/components/data-grid/data-grid-filter-row"
import {
  getHeaderLevel,
  type HeaderLevelItem,
} from "@/components/data-grid/header-levels"
import {
  DataGridColumnMenu,
  DataGridColumnMenuButton,
} from "@/components/data-grid/data-grid-column-menu"
import { useColumnMenuController } from "@/components/data-grid/data-grid-column-menu-controller"
import { useColumnGlide } from "@/components/data-grid/data-grid-motion"
import { isCellControl } from "@/components/data-grid/data-grid-cell-range"
import { FocusContext } from "@/components/data-grid/data-grid-focus"
import { isSelectColumnKey } from "@/components/data-grid/data-grid-keys"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { cn } from "@/lib/utils"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridHeaderProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (header: GridHeader<TData>) => ReactNode
  /** The column menu; default `<DataGridColumnMenu />`, `null` for none. */
  columnMenu?: ReactNode
  /** Drawn under the column headers when the grid's `enableFilterRow` is on; default `<DataGridFilterRow />`. */
  filterRow?: ReactNode
}

const renderHeaderCell = (header: GridHeader<RowData>) => (
  <DataGridHeaderCell header={header} />
)

export const DataGridHeader = forwardRef(function DataGridHeader<
  TData extends RowData = RowData,
>({
  children,
  columnMenu = <DataGridColumnMenu />,
  filterRow = <DataGridFilterRow />,
  className,
  style,
  ...props
}: DataGridHeaderProps<TData>) {
  const render = (children ?? renderHeaderCell) as (
    header: GridHeader<TData>
  ) => ReactNode
  const grid = useGridContext("DataGridHeader")
  const layout = useLayoutContext("DataGridHeader")
  const leafHeaders = grid.getHeaderGroups().at(-1)?.headers ?? []
  const headersById = new Map(
    leafHeaders.map((header) => [header.column.id, header])
  )
  const startGroups = grid.getStartHeaderGroups()
  const centerGroups = grid.getCenterHeaderGroups()
  const endGroups = grid.getEndHeaderGroups()
  const sortableIds = useMemo(
    () =>
      [startGroups, centerGroups, endGroups].flatMap((groups) =>
        sortableHeaderIds(groups[0]?.headers ?? [])
      ),
    [startGroups, centerGroups, endGroups]
  )
  const columnWindow = getColumnWindow(layout)
  const renderItem = ({ header, index }: HeaderLevelItem) =>
    header.isPlaceholder ? (
      <div
        key={header.id}
        aria-hidden
        style={{ flex: "none", width: header.getSize() }}
      />
    ) : (
      <ColumnIndexContext.Provider key={header.id} value={index}>
        {render(header as GridHeader<TData>)}
      </ColumnIndexContext.Provider>
    )
  const rowStyle = {
    display: "flex",
    boxSizing: "border-box",
    height: layout.headerHeight,
  } as const

  return (
    <div
      role="rowgroup"
      data-slot="data-grid-header"
      className={cn("bg-muted font-medium", className)}
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1,
        width: layout.totalWidth,
        minWidth: "100%",
        ...style,
      }}
      {...props}
    >
      <SortableContext
        items={sortableIds}
        strategy={horizontalListSortingStrategy}
      >
        {Array.from({ length: layout.columnHeaderRowCount - 1 }, (_, level) => {
          const items = getHeaderLevel(grid, layout, columnWindow, level)
          return (
            <div
              key={level}
              role="row"
              aria-rowindex={level + 1}
              className="border-b border-border"
              style={rowStyle}
            >
              {items.start.map(renderItem)}
              {items.leadingGap > 0 ? (
                <div
                  aria-hidden
                  style={{ flex: "none", width: items.leadingGap }}
                />
              ) : null}
              {items.center.map(renderItem)}
              {items.trailingGap > 0 ? (
                <div
                  aria-hidden
                  style={{ flex: "none", width: items.trailingGap }}
                />
              ) : null}
              {items.end.map(renderItem)}
            </div>
          )
        })}
        <div
          role="row"
          aria-rowindex={layout.columnHeaderRowCount}
          className="border-b border-border"
          style={rowStyle}
        >
          {renderColumnWindow(columnWindow, layout.columns, (column, index) => {
            const header = headersById.get(column.id)
            if (!header) return null
            return renderItem({ header, index })
          })}
        </div>
      </SortableContext>
      {grid.getHasFilterRow() ? filterRow : null}
      {columnMenu}
    </div>
  )
})

function sortableHeaderIds(headers: GridHeader<RowData>[]): string[] {
  return headers.flatMap((header) => [
    ...(header.isPlaceholder
      ? []
      : [header.subHeaders.length ? header.id : header.column.id]),
    ...sortableHeaderIds(header.subHeaders),
  ])
}

export interface DataGridHeaderCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  header: GridHeader<TData>
}

export const DataGridHeaderCell = forwardRef(function DataGridHeaderCell<
  TData extends RowData = RowData,
>(props: DataGridHeaderCellProps<TData>) {
  return props.header.column.columns.length > 0 ? (
    <ColumnGroupHeaderCell {...props} />
  ) : (
    <LeafHeaderCell {...props} />
  )
})

const ColumnGroupHeaderCell = forwardRef(function ColumnGroupHeaderCell<
  TData extends RowData,
>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onMouseDown,
  onClick,
  ref,
  ...props
}: DataGridHeaderCellProps<TData>) {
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

  return (
    <div
      ref={cellRef}
      role="columnheader"
      aria-colindex={columnIndex + 1}
      aria-colspan={header.colSpan}
      aria-labelledby={children ? undefined : labelId}
      aria-selected={selection.selected || undefined}
      tabIndex={-1}
      data-slot="data-grid-header-cell"
      data-column-group=""
      data-dragging={isDragging || dragged || undefined}
      data-drop-position={dropPosition}
      data-pinned={pinned || undefined}
      data-pinned-edge={edgeColumn ? pinnedColumnEdge(edgeColumn) : undefined}
      className={cn(
        "flex items-center overflow-hidden border-e border-border focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        (isDragging || dragged) && "opacity-50",
        pinned && "bg-muted",
        selection.className,
        pinnedEdgeClass,
        className
      )}
      style={{
        position: "relative",
        flex: "none",
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        width: header.getSize(),
        ...(stickyColumn ? pinnedColumnStyle(stickyColumn) : undefined),
        transform: glideTransform,
        ...style,
      }}
      {...(canReorder ? listeners : undefined)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (selection.handleKeyDown(event)) return
        if (canReorder) listeners?.onKeyDown?.(event)
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event)
        selection.handleMouseDown(event)
      }}
      onClick={(event) => {
        onClick?.(event)
        selection.handleClick(event)
      }}
      {...props}
    >
      {children ?? (
        <>
          <span id={labelId} className="min-w-0 flex-1 truncate">
            {flexRender(column.columnDef.header, header.getContext())}
          </span>
          {canCollapse ? (
            <button
              type="button"
              // Out of the tab order: Enter on the focused group header toggles it.
              tabIndex={-1}
              data-slot="data-grid-column-group-toggle"
              aria-expanded={!collapsed}
              aria-label={column.table
                .getText()
                [collapsed ? "expandColumnGroup" : "collapseColumnGroup"]({
                  column: columnLabel(column as unknown as GridColumn<RowData>),
                })}
              className="flex size-6 flex-none cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              onClick={column.getToggleGroupCollapsedHandler()}
            >
              {collapsed ? (
                <ChevronRight className="size-4 rtl:rotate-180" />
              ) : (
                <ChevronLeft className="size-4 rtl:rotate-180" />
              )}
            </button>
          ) : null}
        </>
      )}
      {dropPosition ? <DropIndicator position={dropPosition} /> : null}
    </div>
  )
})

const LeafHeaderCell = forwardRef(function LeafHeaderCell<
  TData extends RowData,
>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onContextMenu,
  onMouseDown,
  onClick,
  ref,
  ...props
}: DataGridHeaderCellProps<TData>) {
  const labelId = useId()
  const columnMenu = useColumnMenuController("DataGridHeaderCell")
  const menuTrigger = header.isPlaceholder
    ? "none"
    : header.column.getColumnMenuTrigger()
  const columnIndex = useColumnIndex("DataGridHeaderCell")
  const grid = useGridContext("DataGridHeaderCell")
  const layout = useLayoutContext("DataGridHeaderCell")
  const { column } = header
  const rowSpan = layout.columnHeaderRowCount - column.depth
  const align = column.getDataTypeDefinition().align
  const sorted = column.getIsSorted()
  const sortCount = grid.atoms.sorting.get().length
  const label = header.isPlaceholder
    ? null
    : flexRender(column.columnDef.header, header.getContext())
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
  const sortIndicator = sorted ? (
    <SortIndicator
      direction={sorted}
      index={sortCount > 1 ? column.getSortIndex() + 1 : undefined}
    />
  ) : null

  const ownContent = children === undefined && !header.isPlaceholder
  const hasFilter = ownContent && column.getHasFilterUI()
  return (
    <div
      ref={cellRef}
      role="columnheader"
      aria-colindex={columnIndex + 1}
      aria-labelledby={labelId}
      aria-sort={
        sorted === "asc"
          ? "ascending"
          : sorted === "desc"
            ? "descending"
            : undefined
      }
      aria-description={
        sorted && sortCount > 1
          ? grid
              .getText()
              .sortOrder({ index: column.getSortIndex() + 1, count: sortCount })
          : undefined
      }
      aria-selected={selection.selected || undefined}
      tabIndex={-1}
      data-slot="data-grid-header-cell"
      data-column-id={column.id}
      data-dragging={isDragging || dragged || undefined}
      data-drop-position={dropPosition}
      data-pinned={pinned || undefined}
      data-pinned-edge={pinnedColumnEdge(column)}
      data-filtered={column.getIsFiltered() || undefined}
      className={cn(
        "group/header flex items-center gap-1 overflow-hidden focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        align === "end" && "justify-end text-end",
        (isDragging || dragged) && "opacity-50",
        (pinned || rowSpan > 1) && "bg-muted",
        selection.className,
        pinnedEdgeClass,
        className
      )}
      style={{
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
      }}
      {...(canDrag ? listeners : undefined)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (selection.handleKeyDown(event)) return
        if (menuTrigger === "none" || !isColumnMenuKey(event, hasFilter)) {
          if (canDrag) listeners?.onKeyDown?.(event)
          return
        }
        event.preventDefault()
        event.stopPropagation()
        columnMenu.open(column.id, { keyboard: true })
      }}
      onContextMenu={(event) => {
        onContextMenu?.(event)
        if (columnMenu.isOpenFor(column.id)) event.preventDefault()
        if (event.defaultPrevented) return
        if (menuTrigger !== "both" && menuTrigger !== "contextmenu") return
        event.preventDefault()
        event.stopPropagation()
        const { left } = event.currentTarget.getBoundingClientRect()
        columnMenu.open(column.id, { offsetX: event.clientX - left })
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event)
        selection.handleMouseDown(event)
      }}
      onClick={(event) => {
        onClick?.(event)
        selection.handleClick(event)
      }}
      {...props}
    >
      <span id={labelId} style={{ display: "contents" }}>
        {children ??
          (column.getCanSort() && !clickSelects ? (
            <button
              type="button"
              tabIndex={-1}
              data-slot="data-grid-sort-button"
              className={cn(
                "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary",
                align === "end" && "flex-row-reverse"
              )}
              onClick={column.getToggleSortingHandler()}
              onKeyDown={(event) => {
                // Native Enter drops Ctrl/Cmd, so sort here with the event's modifiers.
                if (event.key !== "Enter") return
                event.preventDefault()
                column.getToggleSortingHandler()?.(event)
              }}
            >
              <span className="truncate">{label}</span>
              {sortIndicator}
            </button>
          ) : (
            <span className="min-w-0 flex-1 truncate">{label}</span>
          ))}
      </span>
      {ownContent && clickSelects && column.getCanSort() ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={grid.getText().sortColumn}
          data-slot="data-grid-sort-button"
          className={cn(
            "h-6 min-w-6 flex-none cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
            // takes no room from the label until it is wanted
            sorted
              ? "flex"
              : "hidden group-focus-within/header:flex group-hover/header:flex pointer-coarse:flex"
          )}
          onClick={column.getToggleSortingHandler()}
        >
          {sortIndicator ?? <ArrowUpDown aria-hidden className="size-3.5" />}
        </button>
      ) : null}
      {hasFilter ? <DataGridHeaderFilter header={header} /> : null}
      {menuTrigger === "both" || menuTrigger === "button" ? (
        <DataGridColumnMenuButton header={header} />
      ) : null}
      {dropPosition ? <DropIndicator position={dropPosition} /> : null}
      <DataGridColumnResizeHandle header={header} />
    </div>
  )
})

function SortIndicator({
  direction,
  index,
}: {
  direction: "asc" | "desc"
  index: number | undefined
}) {
  const Arrow = direction === "asc" ? ArrowUp : ArrowDown
  return (
    <span
      aria-hidden
      data-slot="data-grid-sort-indicator"
      data-direction={direction}
      className="flex flex-none items-center text-muted-foreground"
    >
      <Arrow className="size-3.5" />
      {index === undefined ? null : (
        <span className="text-xs tabular-nums">{index}</span>
      )}
    </span>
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
  const select = (mode: ColumnSelectMode) => {
    // selecting the only selected column again unselects it
    if (mode === "replace" && column.getIsOnlySelected()) column.unselect()
    else column.select(mode)
    focus?.focusCells(column.getLeafColumns().map((leaf) => leaf.id))
  }
  return {
    selected,
    clickSelects,
    className: cn(
      // a layer over the background, which pinned headers need opaque
      selected &&
        "bg-linear-to-r from-primary/15 to-primary/15 text-foreground",
      clickSelects && "cursor-pointer select-none"
    ),
    /** Returns whether the key was used up. */
    handleKeyDown: (event: KeyboardEvent) => {
      if (event.target !== event.currentTarget) return false
      if (!isSelectColumnKey(event) || !column.getCanSelect()) return false
      event.preventDefault()
      event.stopPropagation()
      select("replace")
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
            : "replace"
      )
    },
  }
}

function DropIndicator({ position }: { position: "before" | "after" }) {
  return (
    <span
      aria-hidden
      data-slot="data-grid-drop-indicator"
      className="bg-primary"
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        width: 2,
        [position === "after" ? "insetInlineEnd" : "insetInlineStart"]: 0,
      }}
    />
  )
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
