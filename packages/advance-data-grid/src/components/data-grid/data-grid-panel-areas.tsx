"use client"

import {
  closestCenter,
  pointerWithin,
  useDroppable,
  type CollisionDetection,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import type { RowData } from "@tanstack/react-table"
import {
  Columns3Icon,
  GripVerticalIcon,
  Rows3Icon,
  SigmaIcon,
  XIcon,
} from "lucide-react"

import type { DataGridInstance, GridColumn } from "@/headless/features"
import { columnLabel } from "@/components/data-grid/data-grid-dnd"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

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

const areaIcons = {
  rows: Rows3Icon,
  columns: Columns3Icon,
  values: SigmaIcon,
  aggregations: SigmaIcon,
}

export function AreaList({ grid, area }: { grid: AnyGrid; area: PanelArea }) {
  const text = grid.getText()
  const label = areaLabel(grid, area)
  const ids = areaIds(grid, area)
  const Icon = areaIcons[area]
  const { setNodeRef, isOver } = useDroppable({
    id: `area:${area}`,
    data: { area } satisfies DropData,
  })
  return (
    <div
      data-slot="data-grid-panel-section"
      className="flex flex-col gap-2 border-t border-border px-3 py-2.5"
    >
      <h3 className="flex items-center gap-2 font-medium [&_svg]:size-4">
        <Icon aria-hidden />
        {label}
      </h3>
      <SortableContext
        items={ids.map((id) => chipId(area, id))}
        strategy={verticalListSortingStrategy}
      >
        <ul
          ref={setNodeRef}
          aria-label={label}
          data-slot="data-grid-pivot-panel-area"
          data-area={area}
          data-over={isOver || undefined}
          className={cn(
            "flex flex-col gap-1.5 rounded-md border border-dashed data-over:border-primary",
            // room under the chips to drop at the end
            ids.length
              ? "border-transparent pb-3"
              : "min-h-14 items-center justify-center border-border"
          )}
        >
          {ids.map((id) => {
            const column = grid.getColumn(id)
            return column ? (
              <AreaChip key={id} grid={grid} area={area} column={column} />
            ) : null
          })}
          {ids.length === 0 ? (
            <li aria-hidden className="px-2 py-1 text-xs text-muted-foreground">
              {text.pivotPanelAreaEmpty}
            </li>
          ) : null}
        </ul>
      </SortableContext>
    </div>
  )
}

function AreaChip({
  grid,
  area,
  column,
}: {
  grid: AnyGrid
  area: PanelArea
  column: AnyColumn
}) {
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
  return (
    <li
      ref={setNodeRef}
      data-slot="data-grid-pivot-panel-chip"
      data-column-id={column.id}
      className={cn(
        "flex items-center gap-1 rounded-full border border-border bg-muted px-1.5 py-0.5",
        isDragging && "opacity-50"
      )}
      style={{
        transform: sameArea ? CSS.Translate.toString(transform) : undefined,
        transition,
      }}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={text.pivotPanelMoveColumn({
          column: label,
          area: areaLabel(grid, area),
        })}
        className="flex size-6 flex-none cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon aria-hidden className="size-4" />
      </button>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {(area === "values" || area === "aggregations") && options.length > 0 ? (
        <NativeSelect
          size="sm"
          aria-label={text.pivotPanelAggregation({ column: label })}
          value={current && options.includes(current) ? current : options[0]}
          onChange={(event) => column.setAggregation(event.target.value)}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {options.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {grid.getAggregationLabel(option)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ) : null}
      <button
        type="button"
        aria-label={text.pivotPanelRemove({
          column: label,
          area: areaLabel(grid, area),
        })}
        className="flex size-5 flex-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-3"
        onClick={() => placeColumn(grid, column.id, area, null)}
      >
        <XIcon aria-hidden />
      </button>
    </li>
  )
}
