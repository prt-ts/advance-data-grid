"use client"

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { GripVerticalIcon } from "lucide-react"
import { useId, useMemo, useState, type ComponentProps } from "react"

import { reorderColumnIds } from "@/headless/column-reordering-feature"
import type { DataGridInstance, GridColumn } from "@/headless/features"
import { columnLabel } from "@/components/data-grid/data-grid-dnd"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface DataGridColumnsPanelProps<TData extends RowData = RowData>
  extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

type AnyGrid = DataGridInstance<RowData, unknown>
type AnyColumn = GridColumn<RowData>

const keyboardCodes = {
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter", "Tab"],
}

// Display order (start pinned, centre, end pinned), hidden columns included.
function panelColumns(grid: AnyGrid) {
  return [
    ...grid.getStartLeafColumns(),
    ...grid.getCenterLeafColumns(),
    ...grid.getEndLeafColumns(),
  ].filter((column) => column.getCanHide() || column.getCanReorder())
}

function moveColumn(grid: AnyGrid, sourceId: string, targetId: string) {
  const source = grid.getColumn(sourceId)
  const target = grid.getColumn(targetId)
  if (!source || !target) return
  const pinned = source.getIsPinned()
  if (pinned !== target.getIsPinned()) return
  if (pinned) {
    grid.setColumnPinning((old) => ({
      ...old,
      [pinned]:
        reorderColumnIds(grid, old[pinned] ?? [], sourceId, targetId) ??
        old[pinned],
    }))
    return
  }
  const toIndex = grid
    .getAllLeafColumns()
    .findIndex((column) => column.id === targetId)
  grid.moveColumn(sourceId, toIndex)
}

/** Lists every column to search, show or hide, and drag into a new order. */
export function DataGridColumnsPanel<TData extends RowData = RowData>({
  grid: typedGrid,
  className,
  ...props
}: DataGridColumnsPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  const text = grid.getText()
  const [search, setSearch] = useState("")
  return (
    <div
      data-slot="data-grid-columns-panel"
      className={cn("flex min-h-0 flex-col gap-2 p-3", className)}
      {...props}
    >
      <Input
        type="search"
        aria-label={text.columnsPanelSearch}
        placeholder={text.columnsPanelSearch}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Subscribe
        source={grid.store}
        selector={(state) => ({
          columnVisibility: state.columnVisibility,
          columnOrder: state.columnOrder,
          columnPinning: state.columnPinning,
        })}
      >
        {() => <ColumnList grid={grid} search={search} />}
      </Subscribe>
    </div>
  )
}

function ColumnList({ grid, search }: { grid: AnyGrid; search: string }) {
  const text = grid.getText()
  const dndId = useId()
  const [dragging, setDragging] = useState(false)
  const query = search.trim().toLocaleLowerCase()
  const listed = panelColumns(grid).filter((column) =>
    columnLabel(column).toLocaleLowerCase().includes(query)
  )
  const hideable = listed.filter((column) => column.getCanHide())
  const shown = hideable.filter((column) => column.getIsVisible()).length
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes,
    })
  )
  const ids = listed.map((column) => column.id)
  const announcements = useMemo<Announcements>(() => {
    const at = (activeId: UniqueIdentifier, overId: UniqueIdentifier) => ({
      column: columnLabel(grid.getColumn(String(activeId))),
      position: ids.indexOf(String(overId)) + 1,
      count: ids.length,
    })
    return {
      onDragStart: ({ active }) => text.columnPickedUp(at(active.id, active.id)),
      onDragOver: ({ active, over }) =>
        over
          ? text.columnOver(at(active.id, over.id))
          : text.columnNotOver(at(active.id, active.id)),
      onDragEnd: ({ active, over }) =>
        over
          ? text.columnMoved(at(active.id, over.id))
          : text.columnNotOver(at(active.id, active.id)),
      onDragCancel: ({ active }) =>
        text.columnMoveCancelled(at(active.id, active.id)),
    }
  }, [grid, ids, text])

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(false)
    if (over && over.id !== active.id) {
      moveColumn(grid, String(active.id), String(over.id))
    }
  }

  const setAll = (visible: boolean) =>
    grid.setColumnVisibility((old) => ({
      ...old,
      ...Object.fromEntries(hideable.map((column) => [column.id, visible])),
    }))

  if (listed.length === 0) {
    return <p className="text-muted-foreground">{text.columnsPanelNoMatches}</p>
  }
  return (
    <>
      <PanelCheckbox
        label={text.columnsPanelToggleAll}
        checked={hideable.length > 0 && shown === hideable.length}
        indeterminate={shown > 0 && shown < hideable.length}
        disabled={hideable.length === 0}
        onCheckedChange={(checked) => setAll(checked)}
        className="ps-7 font-medium"
      />
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: text.columnsPanelMoveInstructions,
          },
        }}
        onDragStart={() => setDragging(true)}
        onDragCancel={() => setDragging(false)}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul
            aria-label={text.sidePanelColumns}
            className="flex flex-col"
            // Escape cancels the drag, not the side panel.
            onKeyDown={(event) => {
              if (dragging && event.key === "Escape") event.stopPropagation()
            }}
          >
            {listed.map((column) => (
              <ColumnItem key={column.id} column={column} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </>
  )
}

function ColumnItem({ column }: { column: AnyColumn }) {
  const text = column.table.getText()
  const label = columnLabel(column)
  const canReorder = column.getCanReorder()
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id, disabled: { draggable: !canReorder } })
  return (
    <li
      ref={setNodeRef}
      data-slot="data-grid-columns-panel-item"
      data-column-id={column.id}
      data-dragging={isDragging || undefined}
      className={cn(
        "flex items-center gap-1 rounded-md bg-background",
        isDragging && "relative z-10 shadow-md"
      )}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={text.columnsPanelMoveColumn({ column: label })}
        disabled={!canReorder}
        className="flex size-6 flex-none cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:invisible"
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon aria-hidden className="size-4" />
      </button>
      <PanelCheckbox
        label={label}
        checked={column.getIsVisible()}
        disabled={!column.getCanHide()}
        onCheckedChange={(checked) => column.toggleVisibility(checked)}
        className="min-w-0 flex-1"
      />
    </li>
  )
}

function PanelCheckbox({
  label,
  checked,
  indeterminate,
  disabled,
  onCheckedChange,
  className,
}: {
  label: string
  checked: boolean
  indeterminate?: boolean
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
}) {
  const id = useId()
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2 py-1 has-disabled:cursor-default",
        className
      )}
    >
      <Checkbox
        aria-labelledby={id}
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <span id={id} className="truncate">
        {label}
      </span>
    </label>
  )
}
