"use client"

import {
  closestCenter,
  KeyboardSensor,
  pointerWithin,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type Over,
} from "@dnd-kit/core"
import {
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import type { RowData } from "@tanstack/react-table"
import {
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
} from "react"

import type {
  DataGridInstance,
  DataGridState,
  GridColumn,
} from "@/headless/features"
import { columnLabel } from "@/shared/column-label"

export type AnyGrid = DataGridInstance<RowData, unknown>
export type AnyColumn = GridColumn<RowData>
/** `values` holds Pivot Mode's value columns, `aggregations` every column with an Aggregation. */
export type PanelArea = "rows" | "columns" | "values" | "aggregations"

export interface DragData {
  columnId: string
  from: PanelArea | null
}
export interface DropData {
  area: PanelArea | null
  columnId?: string
}

export const keyboardCodes = {
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter", "Tab"],
}

export function areaIds(grid: AnyGrid, area: PanelArea) {
  if (area === "rows") return grid.atoms.grouping.get()
  if (area === "aggregations") {
    return grid
      .getAllLeafColumns()
      .filter(
        (column) => column.getCanPivot() && column.getAggregationName() !== null
      )
      .map((column) => column.id)
  }
  return grid.atoms.pivot.get()[area]
}

export function areaLabel(grid: AnyGrid, area: PanelArea | null) {
  const text = grid.getText()
  if (area === "rows") return text.pivotPanelRowGroups
  if (area === "columns") return text.pivotPanelColumnLabels
  if (area === "values" || area === "aggregations") return text.pivotPanelValues
  return text.pivotPanelColumns
}

const insert = (list: string[], id: string, index = list.length) => {
  const next = list.filter((item) => item !== id)
  next.splice(Math.min(index, next.length), 0, id)
  return next
}

// Moves a column between the panel's areas; row groups and column labels exclude each other.
export function placeColumn(
  grid: AnyGrid,
  columnId: string,
  from: PanelArea | null,
  to: PanelArea | null,
  index?: number
) {
  if (to === "rows" && !grid.getColumn(columnId)?.getCanGroup()) return
  const column = grid.getColumn(columnId)
  if (from === "aggregations" && to !== from) column?.setAggregation(null)
  if (to === "aggregations" && column?.getAggregationName() === null) {
    const [first] = column.getAggregationOptions()
    if (first) column.setAggregation(first)
  }
  const lists = {
    rows: areaIds(grid, "rows"),
    columns: areaIds(grid, "columns"),
    values: areaIds(grid, "values"),
  }
  const next = { ...lists }
  const without = (area: "rows" | "columns" | "values") => {
    if (next[area].includes(columnId)) {
      next[area] = next[area].filter((id) => id !== columnId)
    }
  }
  if (from && from !== "aggregations" && from !== to) without(from)
  if (to === "rows") without("columns")
  if (to === "columns") without("rows")
  if (to && to !== "aggregations") next[to] = insert(next[to], columnId, index)
  if (next.rows !== lists.rows) grid.setGrouping(next.rows)
  if (next.columns !== lists.columns || next.values !== lists.values) {
    grid.setPivot((old) => ({
      ...old,
      columns: next.columns,
      values: next.values,
    }))
  }
}

const chipId = (area: PanelArea, columnId: string) => `${area}:${columnId}`

// Pointer drags hit what is under the pointer (a chip before its area); keyboard drags the nearest chip or empty area.
export const collisionDetection: CollisionDetection = (args) => {
  if (args.pointerCoordinates) {
    const hits = pointerWithin(args)
    const chip = hits.find(
      (hit) =>
        (
          args.droppableContainers.find((c) => c.id === hit.id)?.data
            .current as DropData | undefined
        )?.columnId
    )
    return chip ? [chip] : hits.slice(0, 1)
  }
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter((container) => {
      const data = container.data.current as DropData | undefined
      return data?.columnId || (data?.area && !data.columnId)
    }),
  })
}

/** One of the panel's lists of columns, and what a `SortableContext` around it needs. */
export function usePanelArea(grid: AnyGrid, area: PanelArea) {
  const label = areaLabel(grid, area)
  const ids = areaIds(grid, area)
  const { setNodeRef, isOver } = useDroppable({
    id: `area:${area}`,
    data: { area } satisfies DropData,
  })
  return {
    label,
    sortable: {
      items: ids.map((id) => chipId(area, id)),
      strategy: verticalListSortingStrategy,
    },
    listProps: {
      ref: setNodeRef,
      "aria-label": label,
      "data-slot": "data-grid-pivot-panel-area",
      "data-area": area,
      "data-over": isOver || undefined,
    },
    columns: ids.flatMap((id) => grid.getColumn(id) ?? []),
    emptyText: ids.length ? undefined : grid.getText().pivotPanelAreaEmpty,
  }
}

/** A column in one of the panel's lists: dragged by its handle, with its Aggregation in the value lists. */
export function useAreaChip(grid: AnyGrid, area: PanelArea, column: AnyColumn) {
  const text = grid.getText()
  const label = columnLabel(column)
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
    over,
    items,
  } = useSortable({
    id: chipId(area, column.id),
    data: { columnId: column.id, from: area, area } satisfies DragData &
      DropData,
  })
  const sameArea = over != null && items.includes(over.id)
  const options = column.getAggregationOptions()
  const current = column.getAggregationName()
  return {
    label,
    isDragging,
    chipProps: {
      ref: setNodeRef,
      "data-slot": "data-grid-pivot-panel-chip",
      "data-column-id": column.id,
      style: {
        transform: sameArea ? CSS.Translate.toString(transform) : undefined,
        transition,
      },
    },
    handleProps: {
      ref: setActivatorNodeRef,
      type: "button",
      "aria-label": text.pivotPanelMoveColumn({
        column: label,
        area: areaLabel(grid, area),
      }),
      ...attributes,
      ...listeners,
    } as const,
    aggregation:
      (area === "values" || area === "aggregations") && options.length > 0
        ? {
            label: text.pivotPanelAggregation({ column: label }),
            value: current && options.includes(current) ? current : options[0],
            options: options.map((option) => ({
              value: option,
              label: grid.getAggregationLabel(option),
            })),
            onChange: (value: string) => column.setAggregation(value),
            onPointerDown: (event: PointerEvent) => event.stopPropagation(),
          }
        : undefined,
    removeProps: {
      type: "button",
      "aria-label": text.pivotPanelRemove({
        column: label,
        area: areaLabel(grid, area),
      }),
      onClick: () => placeColumn(grid, column.id, area, null),
    } as const,
  }
}

export interface DataGridPivotPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

export const pivotAreas: PanelArea[] = ["rows", "columns", "values"]

export const selectPivotPanelState = (state: DataGridState) => ({
  grouping: state.grouping,
  pivot: state.pivot,
  columnAggregation: state.columnAggregation,
  columnOrder: state.columnOrder,
})

/** Drags between the Pivot Panel's column list and its areas. */
export function usePivotPanel(grid: AnyGrid) {
  const text = grid.getText()
  const dndId = useId()
  const [active, setActive] = useState<Active | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes,
    })
  )
  const columns = grid
    .getAllLeafColumns()
    .filter((column) => column.getCanPivot())
  const name = (data: unknown) =>
    columnLabel(grid.getColumn((data as DragData | undefined)?.columnId ?? ""))
  const overArea = (over: Over | null) =>
    areaLabel(grid, (over?.data.current as DropData | undefined)?.area ?? null)
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      text.pivotPanelPickedUp({ column: name(active.data.current) }),
    onDragOver: ({ active, over }) =>
      text.pivotPanelOver({
        column: name(active.data.current),
        area: overArea(over),
      }),
    onDragEnd: ({ active, over }) =>
      over
        ? text.pivotPanelDropped({
            column: name(active.data.current),
            area: overArea(over),
          })
        : text.pivotPanelCancelled({ column: name(active.data.current) }),
    onDragCancel: ({ active }) =>
      text.pivotPanelCancelled({ column: name(active.data.current) }),
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActive(null)
    const drag = active.data.current as DragData | undefined
    const drop = over?.data.current as DropData | undefined
    if (!drag || !drop) return
    if (drop.area === null) {
      if (drag.from) placeColumn(grid, drag.columnId, drag.from, null)
      return
    }
    const index = drop.columnId
      ? areaIds(grid, drop.area).indexOf(drop.columnId)
      : undefined
    placeColumn(grid, drag.columnId, drag.from, drop.area, index)
  }

  return {
    columns,
    dndProps: {
      id: dndId,
      sensors,
      collisionDetection,
      accessibility: {
        announcements,
        screenReaderInstructions: {
          draggable: text.pivotPanelMoveInstructions,
        },
      },
      onDragStart: ({ active }: { active: Active }) => setActive(active),
      onDragCancel: () => setActive(null),
      onDragEnd,
    },
    /** The dragged column's name. */
    draggedLabel: active ? name(active.data.current) : undefined,
    // Escape cancels the drag, not the side panel.
    onKeyDown: (event: KeyboardEvent) => {
      if (active && event.key === "Escape") event.stopPropagation()
    },
  }
}

/** The Pivot Panel's list of columns; dropping a column back on it takes it out of the pivot. */
export function usePivotFields(grid: AnyGrid) {
  const { setNodeRef } = useDroppable({
    id: "pivot-fields",
    data: { area: null } satisfies DropData,
  })
  return {
    label: grid.getText().pivotPanelColumns,
    listProps: {
      ref: setNodeRef,
      "aria-label": grid.getText().pivotPanelColumns,
    },
  }
}

/** A column in that list, with a toggle for each area. */
export function usePivotField(grid: AnyGrid, column: AnyColumn) {
  const text = grid.getText()
  const label = columnLabel(column)
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } =
    useDraggable({
      id: `field:${column.id}`,
      data: { columnId: column.id, from: null } satisfies DragData,
    })
  const names = {
    rows: text.pivotPanelGroupBy({ column: label }),
    columns: text.pivotPanelPivotBy({ column: label }),
    values: text.pivotPanelAddValue({ column: label }),
  }
  return {
    label,
    isDragging,
    fieldProps: {
      ref: setNodeRef,
      "data-slot": "data-grid-pivot-panel-field",
      "data-column-id": column.id,
    },
    handleProps: {
      ref: setActivatorNodeRef,
      type: "button",
      tabIndex: -1,
      "aria-label": text.pivotPanelDragColumn({ column: label }),
      onPointerDown: (event: PointerEvent) => {
        listeners?.onPointerDown?.(event)
      },
    } as const,
    toggles: (["rows", "columns", "values"] as const).map((area) => {
      const pressed = areaIds(grid, area).includes(column.id)
      return {
        area,
        toggleProps: {
          type: "button",
          "aria-label": names[area],
          "aria-pressed": pressed,
          title: names[area],
          disabled: area === "rows" && !column.getCanGroup(),
          onClick: () =>
            pressed
              ? placeColumn(grid, column.id, area, null)
              : placeColumn(grid, column.id, null, area),
        } as const,
      }
    }),
  }
}
