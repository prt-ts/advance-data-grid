"use client"

import {
  closestCenter,
  DndContext,
  pointerWithin,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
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

// Chips only reorder among chips; headers prefer the Group Panel under the pointer.
const collisionDetection: CollisionDetection = (args) => {
  const groupTargets = args.droppableContainers.filter((container) =>
    isGroupTarget(container.data.current)
  )
  if (isGroupChipDrag(args.active.data.current)) {
    return closestCenter({ ...args, droppableContainers: groupTargets })
  }
  if (!args.pointerCoordinates) return closestCenter(args)
  const hits = pointerWithin({ ...args, droppableContainers: groupTargets })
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

export function columnLabel(column: GridColumn<RowData> | undefined) {
  const header = column?.columnDef.header
  return typeof header === "string" ? header : (column?.id ?? "")
}

const keyboardCodes = {
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter", "Tab"],
}

export function DataGridDndContext({
  id,
  grid,
  children,
}: {
  id: string
  grid: AnyDataGrid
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
    const groupPosition = (columnId: string) => {
      const grouping = grid.atoms.grouping.get()
      return `position ${grouping.indexOf(columnId) + 1} of ${grouping.length}`
    }
    return {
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
  }, [grid])

  const onDragStart = ({ active }: DragStartEvent) => {
    const data = active.data.current
    if (isColumnDrag(data) || isGroupChipDrag(data)) {
      setActiveColumnId(data.columnId)
    }
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveColumnId(null)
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

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "To move a column, focus its header and press space. Use the left and right arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
        },
      }}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveColumnId(null)}
    >
      <GroupPanelPresenceContext value={groupPanelPresence}>
        {children}
      </GroupPanelPresenceContext>
      <DragOverlay dropAnimation={null} style={{ pointerEvents: "none" }}>
        {activeHeader ? (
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
