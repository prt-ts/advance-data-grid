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
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import type { GridColumn } from "@/headless/features"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"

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
  return use(GroupPanelPresenceContext)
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
  position: "before" | "after" | undefined
  describedBy: string
}

const idleRowDrag = {
  activeRowId: null,
  overRowId: null,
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

const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
})

export function columnLabel(column: GridColumn<RowData> | undefined) {
  const header = column?.columnDef.header
  return typeof header === "string" ? header : (column?.id ?? "")
}

const columnInstructions =
  "To move a column, focus its header and press space. Use the left and right arrow keys to choose its new place, then press space to drop it, or escape to cancel."
const rowInstructions =
  "To move a row, focus its drag handle and press space. Use the up and down arrow keys to choose its new place, then press space to drop it, or escape to cancel."

const keyboardCodes = {
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter", "Tab"],
}

export function DataGridDndContext({
  id,
  grid,
  onRowDragChange,
  children,
}: {
  id: string
  grid: AnyDataGrid
  onRowDragChange?: (rowId: string | null) => void
  children: ReactNode
}) {
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null)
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
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes,
    })
  )

  const announcements = useMemo<Announcements>(() => {
    const label = (columnId: UniqueIdentifier) =>
      columnLabel(grid.getColumn(String(columnId)))
    const position = (columnId: UniqueIdentifier) => {
      const visible = grid.getVisibleLeafColumns()
      const index = visible.findIndex((column) => column.id === columnId)
      return `position ${index + 1} of ${visible.length}`
    }
    const rowLabel = (data: unknown) =>
      isRowDrag(data) ? grid.getRow(data.rowId, true).getLabel() : ""
    const rowPosition = (data: unknown) => {
      const sortable = sortableIndex(data)
      return sortable
        ? `position ${sortable.index + 1} of ${sortable.items.length}`
        : ""
    }
    const groupPosition = (columnId: string) => {
      const grouping = grid.atoms.grouping.get()
      return `position ${grouping.indexOf(columnId) + 1} of ${grouping.length}`
    }
    const columns: Announcements = {
      onDragStart: ({ active }) => {
        const data = active.data.current
        return isGroupChipDrag(data)
          ? `Picked up group ${label(data.columnId)}, ${groupPosition(data.columnId)}.`
          : `Picked up column ${label(active.id)}, ${position(active.id)}.`
      },
      onDragOver: ({ active, over }) => {
        const data = active.data.current
        const target = over?.data.current
        if (isGroupChipDrag(data)) {
          return isGroupChipDrag(target)
            ? `Group ${label(data.columnId)} is over ${groupPosition(target.columnId)}.`
            : `Group ${label(data.columnId)} is not over a group.`
        }
        if (isGroupTarget(target)) {
          return `Column ${label(active.id)} is over the group panel.`
        }
        return over
          ? `Column ${label(active.id)} is over ${position(over.id)}.`
          : `Column ${label(active.id)} is not over a column.`
      },
      onDragEnd: ({ active, over }) => {
        const data = active.data.current
        if (isGroupChipDrag(data)) {
          return `Group ${label(data.columnId)} moved to ${groupPosition(data.columnId)}.`
        }
        if (isGroupTarget(over?.data.current)) {
          return `Rows grouped by ${label(active.id)}, ${groupPosition(String(active.id))}.`
        }
        return `Column ${label(active.id)} moved to ${position(active.id)}.`
      },
      onDragCancel: ({ active }) => {
        const data = active.data.current
        return isGroupChipDrag(data)
          ? `Moving group ${label(data.columnId)} was cancelled.`
          : `Moving column ${label(active.id)} was cancelled.`
      },
    }
    return {
      onDragStart: (event) =>
        isRowDrag(event.active.data.current)
          ? `Picked up row ${rowLabel(event.active.data.current)}, ${rowPosition(event.active.data.current)}.`
          : columns.onDragStart(event),
      onDragOver: (event) =>
        isRowDrag(event.active.data.current)
          ? event.over
            ? `Row ${rowLabel(event.active.data.current)} is over ${rowPosition(event.over.data.current)}.`
            : `Row ${rowLabel(event.active.data.current)} is not over a row.`
          : columns.onDragOver(event),
      onDragEnd: (event) =>
        isRowDrag(event.active.data.current)
          ? `Row ${rowLabel(event.active.data.current)} moved to ${rowPosition((event.over ?? event.active).data.current)}.`
          : columns.onDragEnd(event),
      onDragCancel: (event) =>
        isRowDrag(event.active.data.current)
          ? `Moving row ${rowLabel(event.active.data.current)} was cancelled.`
          : columns.onDragCancel(event),
    }
  }, [grid])

  const onDragStart = ({ active }: DragStartEvent) => {
    if (isRowDrag(active.data.current)) {
      setRowDrag({ ...idleRowDrag, activeRowId: active.data.current.rowId })
      onRowDragChange?.(active.data.current.rowId)
    }
    const data = active.data.current
    if (isColumnDrag(data) || isGroupChipDrag(data)) {
      setActiveColumnId(data.columnId)
    }
  }

  const onDragOver = ({ active, over }: DragOverEvent) => {
    const from = active.data.current
    if (!isRowDrag(from)) return
    const to = over?.data.current
    const fromIndex = sortableIndex(from)?.index ?? -1
    const toIndex = sortableIndex(to)?.index ?? -1
    setRowDrag({
      activeRowId: from.rowId,
      overRowId: isRowDrag(to) && to.rowId !== from.rowId ? to.rowId : null,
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
      grid.setColumnPinning((old) => {
        const ids = [...old[region]]
        ids.splice(ids.indexOf(from.columnId), 1)
        ids.splice(old[region].indexOf(to.columnId), 0, from.columnId)
        return { ...old, [region]: ids }
      })
      return
    }
    const toIndex = grid
      .getAllLeafColumns()
      .findIndex((column) => column.id === to.columnId)
    grid.moveColumn(from.columnId, toIndex)
  }

  const activeHeader = activeColumnId
    ? grid
        .getHeaderGroups()
        .at(-1)
        ?.headers.find((header) => header.column.id === activeColumnId)
    : undefined

  const activeRow = rowDrag.activeRowId
    ? grid.getRow(rowDrag.activeRowId, true)
    : undefined

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: canDragRows
            ? `${columnInstructions} ${rowInstructions}`
            : columnInstructions,
        },
      }}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveColumnId(null)
        setRowDrag(idleRowDrag)
        onRowDragChange?.(null)
      }}
    >
      <RowDragContext value={rowDragState}>
        <GroupPanelPresenceContext value={groupPanelPresence}>
          {children}
        </GroupPanelPresenceContext>
      </RowDragContext>
      <DragOverlay
        dropAnimation={null}
        style={{ pointerEvents: "none" }}
        modifiers={activeRow ? [restrictToVerticalAxis] : undefined}
      >
        {activeRow ? (
          <div
            aria-hidden
            data-slot="data-grid-drag-preview"
            className="flex h-full w-max items-center rounded-md border border-border bg-background px-3 text-sm text-foreground shadow-md"
          >
            {activeRow.getLabel()}
          </div>
        ) : activeHeader ? (
          <div
            aria-hidden
            data-slot="data-grid-drag-preview"
            className="flex h-full items-center rounded-md border border-border bg-muted px-3 text-sm font-medium text-foreground shadow-md"
          >
            {flexRender(
              activeHeader.column.columnDef.header,
              activeHeader.getContext()
            )}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
