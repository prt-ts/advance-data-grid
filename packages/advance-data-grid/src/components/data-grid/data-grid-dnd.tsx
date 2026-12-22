"use client"

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { flexRender, type RowData } from "@tanstack/react-table"
import { useMemo, useState, type ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import {
  getColumnDropUnit,
  reorderColumnIds,
} from "@/headless/column-reordering-feature"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"

export interface ColumnDragData {
  type: "column"
  columnId: string
  pinned: "start" | "end" | false
}

export function isColumnDrag(data: unknown): data is ColumnDragData {
  return (data as ColumnDragData | undefined)?.type === "column"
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

// Arrow keys centre the dragged header on the nearest column it can drop beside.
function columnKeyboardCoordinates(
  grid: AnyDataGrid
): KeyboardCoordinateGetter {
  return (event, { context, currentCoordinates }) => {
    const step =
      event.code === "ArrowLeft" ? -1 : event.code === "ArrowRight" ? 1 : 0
    if (event.code.startsWith("Arrow")) event.preventDefault()
    const { active, collisionRect, droppableRects, droppableContainers } =
      context
    const from = active?.data.current
    if (!step || !collisionRect || !isColumnDrag(from)) return undefined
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
  const coordinateGetter = useMemo(
    () => columnKeyboardCoordinates(grid),
    [grid]
  )
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter, keyboardCodes })
  )

  const announcements = useMemo<Announcements>(() => {
    const label = (columnId: UniqueIdentifier) =>
      columnLabel(grid.getColumn(String(columnId)))
    const position = (columnId: UniqueIdentifier) => {
      const visible = grid.getVisibleLeafColumns()
      const leaves = new Set(
        grid
          .getColumn(String(columnId))
          ?.getLeafColumns()
          .map((leaf) => leaf.id)
      )
      const index = visible.findIndex((column) => leaves.has(column.id))
      return `position ${index + 1} of ${visible.length}`
    }
    const id = (item: { id: UniqueIdentifier; data: { current?: unknown } }) =>
      isColumnDrag(item.data.current) ? item.data.current.columnId : item.id
    return {
      onDragStart: ({ active }) =>
        `Picked up column ${label(id(active))}, ${position(id(active))}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `Column ${label(id(active))} is over ${position(id(over))}.`
          : `Column ${label(id(active))} is not over a column.`,
      onDragEnd: ({ active }) =>
        `Column ${label(id(active))} moved to ${position(id(active))}.`,
      onDragCancel: ({ active }) =>
        `Moving column ${label(id(active))} was cancelled.`,
    }
  }, [grid])

  const onDragStart = ({ active }: DragStartEvent) => {
    if (isColumnDrag(active.data.current)) {
      setActiveColumnId(active.data.current.columnId)
    }
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveColumnId(null)
    if (!over || !isColumnDrag(active.data.current)) return
    const from = active.data.current
    const to = over.data.current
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

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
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
      {children}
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
