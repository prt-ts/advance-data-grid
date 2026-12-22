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
  type DragOverEvent,
  type DragStartEvent,
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import { createContext, useMemo, useState, type ReactNode } from "react"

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
    const columns: Announcements = {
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
    if (isColumnDrag(active.data.current)) {
      setActiveColumnId(active.data.current.columnId)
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
    if (!over || !isColumnDrag(active.data.current)) return
    const from = active.data.current
    const to = over.data.current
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
      collisionDetection={closestCenter}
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
      <RowDragContext value={rowDragState}>{children}</RowDragContext>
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
