"use client"

import {
  closestCenter,
  pointerWithin,
  useDroppable,
  type CollisionDetection,
} from "@dnd-kit/core"
import { useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import type { RowData } from "@tanstack/react-table"
import type { PointerEvent } from "react"

import type { DataGridInstance, GridColumn } from "@/headless/features"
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
