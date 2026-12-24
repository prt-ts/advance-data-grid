"use client"

import {
  closestCenter,
  DndContext,
  pointerWithin,
  rectIntersection,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react"

import type { GridColumn, GridHeader, GridRow } from "@/headless/features"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  getColumnDropUnit,
  reorderColumnIds,
} from "@/headless/column-reordering-feature"
import {
  ColumnDragContext,
  useLayoutContext,
  type AnyDataGrid,
} from "@/shared/data-grid-context"
import { columnLabel } from "@/shared/column-label"
import {
  ColumnMotionContext,
  getColumnDragShifts,
  measureDroppable,
  MotionContext,
  motionDuration,
  motionEasing,
  prefersReducedMotion,
  useColumnMotion,
  useMotion,
} from "@/shared/data-grid-motion"

export interface ColumnDragData {
  type: "column"
  columnId: string
  pinned: "start" | "end" | false
}

export function isColumnDrag(data: unknown): data is ColumnDragData {
  return (data as ColumnDragData | undefined)?.type === "column"
}

export interface GroupPanelDropData {
  type: "group-panel"
}

export interface GroupChipDragData {
  type: "group-chip"
  columnId: string
}

export const groupPanelDropId = "data-grid-group-panel"
export const groupChipDragId = (columnId: string) =>
  `data-grid-group-chip:${columnId}`

export function isGroupPanelDrop(data: unknown): data is GroupPanelDropData {
  return (data as GroupPanelDropData | undefined)?.type === "group-panel"
}

export function isGroupChipDrag(data: unknown): data is GroupChipDragData {
  return (data as GroupChipDragData | undefined)?.type === "group-chip"
}

const isGroupTarget = (data: unknown) =>
  isGroupPanelDrop(data) || isGroupChipDrag(data)

// Chips only reorder among chips; headers prefer the Group Panel under the pointer
// (or, from the keyboard, under the dragged header).
const collisionDetection: CollisionDetection = (args) => {
  const groupTargets = args.droppableContainers.filter((container) =>
    isGroupTarget(container.data.current)
  )
  if (isGroupChipDrag(args.active.data.current)) {
    return closestCenter({ ...args, droppableContainers: groupTargets })
  }
  const groupArgs = { ...args, droppableContainers: groupTargets }
  const hits = args.pointerCoordinates
    ? pointerWithin(groupArgs)
    : rectIntersection(groupArgs)
  const chip = hits.find((hit) =>
    isGroupChipDrag(hit.data?.droppableContainer.data.current)
  )
  if (chip) return [chip]
  if (hits.length) return hits
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (container) => !isGroupTarget(container.data.current)
    ),
  })
}

const GroupPanelPresenceContext = createContext<{
  mounted: boolean
  register: () => () => void
}>({ mounted: false, register: () => () => {} })

/** True while a Group Panel is rendered in this grid, so headers can be dragged to it. */
export function useGroupPanelPresence() {
  return useContext(GroupPanelPresenceContext)
}
export interface RowDragData {
  type: "row"
  rowId: string
}

export function isRowDrag(data: unknown): data is RowDragData {
  return (data as RowDragData | undefined)?.type === "row"
}

/** Sortable id of a row, kept apart from column ids. */
export function rowDragId(rowId: string) {
  return `data-grid-row:${rowId}`
}

export interface RowDragState {
  enabled: boolean
  activeRowId: string | null
  overRowId: string | null
  /** Positions among the centre rows of the dragged row and the row it would drop on; -1 when none. */
  activeIndex: number
  overIndex: number
  position: "before" | "after" | undefined
  describedBy: string
}

const idleRowDrag = {
  activeRowId: null,
  overRowId: null,
  activeIndex: -1,
  overIndex: -1,
  position: undefined,
} as const

export const RowDragContext = createContext<RowDragState>({
  enabled: false,
  describedBy: "",
  ...idleRowDrag,
})

function sortableIndex(data: unknown) {
  return (
    data as { sortable?: { index: number; items: unknown[] } } | undefined
  )?.sortable
}

const measuring = { droppable: { measure: measureDroppable } }
const noShifts: ReadonlyMap<string, number> = new Map()

const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
})

const keyboardCodes = {
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter", "Tab"],
}

// Left/Right centre a dragged header on the nearest column it can drop beside; other keys
// and drags (rows, group chips, a header going up to the Group Panel) move between droppables.
function columnKeyboardCoordinates(
  grid: AnyDataGrid
): KeyboardCoordinateGetter {
  return (event, args) => {
    const { context, currentCoordinates } = args
    const step =
      event.code === "ArrowLeft" ? -1 : event.code === "ArrowRight" ? 1 : 0
    const { active, collisionRect, droppableRects, droppableContainers } =
      context
    const from = active?.data.current
    if (!step || !isColumnDrag(from)) {
      return sortableKeyboardCoordinates(event, args)
    }
    event.preventDefault()
    if (!collisionRect) return undefined
    const source = grid.getColumn(from.columnId)
    const center = collisionRect.left + collisionRect.width / 2
    let best: { center: number; distance: number } | undefined
    for (const container of droppableContainers.getEnabled()) {
      const rect = droppableRects.get(container.id)
      const to = container.data.current
      if (!rect || !source || !isColumnDrag(to)) continue
      const target = grid.getColumn(to.columnId)
      if (!target || getColumnDropUnit(source, target) === source) continue
      const targetCenter = rect.left + rect.width / 2
      const distance = (targetCenter - center) * step
      if (distance > 0.5 && (!best || distance < best.distance)) {
        best = { center: targetCenter, distance }
      }
    }
    return best
      ? { x: best.center - collisionRect.width / 2, y: currentCoordinates.y }
      : undefined
  }
}

/** What the pointer carries: a row, whole columns, or a header alone (dragged from a Group Panel). */
export type DragPreview =
  | { kind: "row"; row: GridRow<RowData> }
  | {
      kind: "columns"
      grid: AnyDataGrid
      /** As it was during the drag: draw from this, not from context, so the preview keeps its look while it drops. */
      layout: DataGridVirtualizer<RowData>
      header: GridHeader<RowData>
      columns: GridColumn<RowData>[]
    }
  | { kind: "header"; header: GridHeader<RowData> }

/** The visible leaf columns a drag of `columnId` in pinned area `pinned` moves, in laid-out order. */
function getDraggedColumns(
  layout: DataGridVirtualizer<RowData>,
  grid: AnyDataGrid,
  columnId: string,
  pinned: "start" | "end" | false
) {
  const leaves = new Set(grid.getColumn(columnId)?.getLeafColumns())
  return layout.columns.filter(
    (column) => leaves.has(column) && column.getIsPinned() === pinned
  )
}

export function DataGridDndContext({
  id,
  grid,
  animate = true,
  onRowDragChange,
  Preview,
  children,
}: {
  id: string
  grid: AnyDataGrid
  animate?: boolean
  onRowDragChange?: (rowId: string | null) => void
  Preview: ComponentType<{ preview: DragPreview }>
  children: ReactNode
}) {
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null)
  const [columnDrag, setColumnDrag] = useState<ColumnDragData | null>(null)
  const [columnOverId, setColumnOverId] = useState<string | null>(null)
  const layout = useLayoutContext("DataGridDndContext")
  const motion = useMotion(animate, layout, grid)
  const [groupPanels, setGroupPanels] = useState(0)
  const register = useCallback(() => {
    setGroupPanels((count) => count + 1)
    return () => setGroupPanels((count) => count - 1)
  }, [])
  const groupPanelPresence = useMemo(
    () => ({ mounted: groupPanels > 0, register }),
    [groupPanels, register]
  )
  const [rowDrag, setRowDrag] =
    useState<Omit<RowDragState, "enabled" | "describedBy">>(idleRowDrag)
  const canDragRows = grid.getCanDragRows()
  const rowDragState = useMemo(
    () => ({ ...rowDrag, enabled: canDragRows, describedBy: id }),
    [rowDrag, canDragRows, id]
  )
  const coordinateGetter = useMemo(
    () => columnKeyboardCoordinates(grid),
    [grid]
  )
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter, keyboardCodes })
  )

  const text = grid.getText()
  const announcements = useMemo<Announcements>(() => {
    const labelOf = (columnId: UniqueIdentifier) =>
      columnLabel(grid.getColumn(String(columnId)))
    const at = (activeId: UniqueIdentifier, overId = activeId) => {
      const visible = grid.getVisibleLeafColumns()
      const leaves = new Set(
        grid
          .getColumn(String(overId))
          ?.getLeafColumns()
          .map((leaf) => leaf.id)
      )
      return {
        column: labelOf(activeId),
        position: visible.findIndex((column) => leaves.has(column.id)) + 1,
        count: visible.length,
      }
    }
    const id = (item: { id: UniqueIdentifier; data: { current?: unknown } }) =>
      isColumnDrag(item.data.current) ? item.data.current.columnId : item.id
    const row = (data: unknown) => {
      const sortable = sortableIndex(data)
      return {
        row: isRowDrag(data) ? grid.getRow(data.rowId, true).getLabel() : "",
        position: (sortable?.index ?? -1) + 1,
        count: sortable?.items.length ?? 0,
      }
    }
    const group = (columnId: string) => {
      const grouping = grid.atoms.grouping.get()
      return {
        column: labelOf(columnId),
        position: grouping.indexOf(columnId) + 1,
        count: grouping.length,
      }
    }
    const columns: Announcements = {
      onDragStart: ({ active }) => {
        const data = active.data.current
        return isGroupChipDrag(data)
          ? text.groupPickedUp(group(data.columnId))
          : text.columnPickedUp(at(id(active)))
      },
      onDragOver: ({ active, over }) => {
        const data = active.data.current
        const target = over?.data.current
        if (isGroupChipDrag(data)) {
          return isGroupChipDrag(target)
            ? text.groupOver({
                ...group(target.columnId),
                column: labelOf(data.columnId),
              })
            : text.groupNotOver({ column: labelOf(data.columnId) })
        }
        if (isGroupTarget(target)) {
          return text.columnOverGroupPanel({ column: labelOf(id(active)) })
        }
        return over
          ? text.columnOver(at(id(active), id(over)))
          : text.columnNotOver(at(id(active)))
      },
      onDragEnd: ({ active, over }) => {
        const data = active.data.current
        if (isGroupChipDrag(data)) {
          return text.groupMoved(group(data.columnId))
        }
        if (isGroupTarget(over?.data.current)) {
          return text.rowsGroupedBy(group(String(id(active))))
        }
        return text.columnMoved(at(id(active)))
      },
      onDragCancel: ({ active }) => {
        const data = active.data.current
        return isGroupChipDrag(data)
          ? text.groupMoveCancelled({ column: labelOf(data.columnId) })
          : text.columnMoveCancelled(at(id(active)))
      },
    }
    return {
      onDragStart: (event) =>
        isRowDrag(event.active.data.current)
          ? text.rowPickedUp(row(event.active.data.current))
          : columns.onDragStart(event),
      onDragOver: (event) =>
        isRowDrag(event.active.data.current)
          ? event.over
            ? text.rowOver({
                ...row(event.over.data.current),
                row: row(event.active.data.current).row,
              })
            : text.rowNotOver(row(event.active.data.current))
          : columns.onDragOver(event),
      onDragEnd: (event) =>
        isRowDrag(event.active.data.current)
          ? text.rowMoved({
              ...row((event.over ?? event.active).data.current),
              row: row(event.active.data.current).row,
            })
          : columns.onDragEnd(event),
      onDragCancel: (event) =>
        isRowDrag(event.active.data.current)
          ? text.rowMoveCancelled(row(event.active.data.current))
          : columns.onDragCancel(event),
    }
  }, [grid, text])

  const onDragStart = ({ active }: DragStartEvent) => {
    if (isRowDrag(active.data.current)) {
      const index = sortableIndex(active.data.current)?.index ?? -1
      setRowDrag({
        ...idleRowDrag,
        activeRowId: active.data.current.rowId,
        activeIndex: index,
        overIndex: index,
      })
      onRowDragChange?.(active.data.current.rowId)
    }
    const data = active.data.current
    if (isColumnDrag(data) || isGroupChipDrag(data)) {
      setActiveColumnId(data.columnId)
    }
    if (isColumnDrag(data)) setColumnDrag(data)
  }

  const onDragOver = ({ active, over }: DragOverEvent) => {
    const from = active.data.current
    const to = over?.data.current
    if (isColumnDrag(from)) {
      setColumnOverId(isColumnDrag(to) ? to.columnId : null)
    }
    if (!isRowDrag(from)) return
    const fromIndex = sortableIndex(from)?.index ?? -1
    const toIndex = isRowDrag(to) ? (sortableIndex(to)?.index ?? -1) : -1
    setRowDrag({
      activeRowId: from.rowId,
      overRowId: isRowDrag(to) && to.rowId !== from.rowId ? to.rowId : null,
      activeIndex: fromIndex,
      overIndex: toIndex,
      position:
        isRowDrag(to) && toIndex !== fromIndex
          ? toIndex > fromIndex
            ? "after"
            : "before"
          : undefined,
    })
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveColumnId(null)
    setColumnDrag(null)
    setColumnOverId(null)
    setRowDrag(idleRowDrag)
    onRowDragChange?.(null)
    if (isRowDrag(active.data.current)) {
      const to = over?.data.current
      if (isRowDrag(to)) grid.moveRow(active.data.current.rowId, to.rowId)
      return
    }
    if (!over) return
    const from = active.data.current
    const to = over.data.current
    if (isGroupChipDrag(from) || (isColumnDrag(from) && isGroupTarget(to))) {
      if (!isGroupTarget(to) || !grid.getColumn(from.columnId)?.getCanGroup()) {
        return
      }
      const grouping = grid.atoms.grouping.get()
      const index = isGroupChipDrag(to)
        ? grouping.indexOf(to.columnId)
        : grouping.length
      grid.groupByColumn(from.columnId, index)
      return
    }
    if (!isColumnDrag(from)) return
    if (!isColumnDrag(to) || to.pinned !== from.pinned) return
    if (from.pinned) {
      const region = from.pinned
      grid.setColumnPinning((old) => ({
        ...old,
        [region]:
          reorderColumnIds(grid, old[region], from.columnId, to.columnId) ??
          old[region],
      }))
      return
    }
    const toIndex = grid
      .getAllLeafColumns()
      .findIndex((column) => column.id === to.columnId)
    grid.moveColumn(from.columnId, toIndex)
  }

  const activeHeader = activeColumnId
    ? grid
        .getFlatHeaders()
        .find(
          (header) =>
            header.column.id === activeColumnId && !header.isPlaceholder
        )
    : undefined

  const draggedColumns = columnDrag
    ? getDraggedColumns(layout, grid, columnDrag.columnId, columnDrag.pinned)
    : undefined
  const draggedKey = draggedColumns?.map((column) => column.id).join("\n")
  const draggedIds = useMemo(() => {
    if (!columnDrag || draggedKey === undefined) return null
    const groups =
      grid
        .getColumn(columnDrag.columnId)
        ?.getFlatColumns()
        .filter((column) => column.columns.length > 0)
        .map((column) => column.id) ?? []
    return new Set([...groups, ...(draggedKey ? draggedKey.split("\n") : [])])
  }, [grid, columnDrag, draggedKey])

  const activeRow = rowDrag.activeRowId
    ? grid.getRow(rowDrag.activeRowId, true)
    : undefined

  const preview: DragPreview | undefined = activeRow
    ? { kind: "row", row: activeRow }
    : activeHeader && draggedColumns
      ? {
          kind: "columns",
          grid,
          layout,
          header: activeHeader,
          columns: draggedColumns,
        }
      : activeHeader
        ? { kind: "header", header: activeHeader }
        : undefined

  const columnShifts = columnDrag
    ? getColumnDragShifts(
        layout,
        grid,
        columnDrag.columnId,
        columnOverId,
        columnDrag.pinned
      )
    : noShifts
  const columnMotion = useColumnMotion(layout, grid, columnShifts, motion)
  const animates = motion.enabled && !prefersReducedMotion()

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={collisionDetection}
      measuring={measuring}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: canDragRows
            ? `${text.columnMoveInstructions} ${text.rowMoveInstructions}`
            : text.columnMoveInstructions,
        },
      }}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveColumnId(null)
        setColumnDrag(null)
        setColumnOverId(null)
        setRowDrag(idleRowDrag)
        onRowDragChange?.(null)
      }}
    >
      <MotionContext.Provider value={motion}>
        <RowDragContext.Provider value={rowDragState}>
          <GroupPanelPresenceContext.Provider value={groupPanelPresence}>
            <ColumnDragContext.Provider value={draggedIds}>
              <ColumnMotionContext.Provider value={columnMotion}>
                {children}
              </ColumnMotionContext.Provider>
            </ColumnDragContext.Provider>
          </GroupPanelPresenceContext.Provider>
        </RowDragContext.Provider>
      </MotionContext.Provider>
      <DragOverlay
        dropAnimation={
          animates ? { duration: motionDuration, easing: motionEasing } : null
        }
        style={{ pointerEvents: "none" }}
        modifiers={activeRow ? [restrictToVerticalAxis] : undefined}
      >
        {preview ? <Preview preview={preview} /> : null}
      </DragOverlay>
    </DndContext>
  )
}
