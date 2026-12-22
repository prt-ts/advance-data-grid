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
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import { useId, useMemo, useState, type ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"

export interface ColumnDragData {
  type: "column"
  columnId: string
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

export function DataGridDndContext({
  grid,
  children,
}: {
  grid: AnyDataGrid
  children: ReactNode
}) {
  const id = useId()
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null)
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
    return {
      onDragStart: ({ active }) =>
        `Picked up column ${label(active.id)}, ${position(active.id)}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `Column ${label(active.id)} is over ${position(over.id)}.`
          : `Column ${label(active.id)} is not over a column.`,
      onDragEnd: ({ active }) =>
        `Column ${label(active.id)} moved to ${position(active.id)}.`,
      onDragCancel: ({ active }) =>
        `Moving column ${label(active.id)} was cancelled.`,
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
    if (!isColumnDrag(over.data.current)) return
    const target = over.data.current.columnId
    const toIndex = grid
      .getAllLeafColumns()
      .findIndex((column) => column.id === target)
    grid.moveColumn(active.data.current.columnId, toIndex)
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
      collisionDetection={closestCenter}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "To move a column, press space. Use the left and right arrow keys to choose its new place, then press space to drop it, or escape to cancel.",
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
