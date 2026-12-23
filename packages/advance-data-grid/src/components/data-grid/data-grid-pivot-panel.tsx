"use client"

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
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
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  Columns3Icon,
  GripVerticalIcon,
  Rows3Icon,
  SigmaIcon,
  XIcon,
} from "lucide-react"
import { useId, useState, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance, GridColumn } from "@/headless/features"
import { columnLabel } from "@/components/data-grid/data-grid-dnd"
import { Checkbox } from "@/components/ui/checkbox"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

export interface DataGridPivotPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

type AnyGrid = DataGridInstance<RowData, unknown>
type AnyColumn = GridColumn<RowData>
type PivotArea = "rows" | "columns" | "values"

interface DragData {
  columnId: string
  from: PivotArea | null
}
interface DropData {
  area: PivotArea | null
  columnId?: string
}

const areas: PivotArea[] = ["rows", "columns", "values"]
const keyboardCodes = {
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter", "Tab"],
}

function areaIds(grid: AnyGrid, area: PivotArea) {
  if (area === "rows") return grid.atoms.grouping.get()
  return grid.atoms.pivot.get()[area]
}

function areaLabel(grid: AnyGrid, area: PivotArea | null) {
  const text = grid.getText()
  if (area === "rows") return text.pivotPanelRowGroups
  if (area === "columns") return text.pivotPanelColumnLabels
  if (area === "values") return text.pivotPanelValues
  return text.pivotPanelColumns
}

const insert = (list: string[], id: string, index = list.length) => {
  const next = list.filter((item) => item !== id)
  next.splice(Math.min(index, next.length), 0, id)
  return next
}

// Moves a column between the panel's areas; row groups and column labels exclude each other.
function placeColumn(
  grid: AnyGrid,
  columnId: string,
  from: PivotArea | null,
  to: PivotArea | null,
  index?: number
) {
  if (to === "rows" && !grid.getColumn(columnId)?.getCanGroup()) return
  const lists = Object.fromEntries(
    areas.map((area) => [area, areaIds(grid, area)])
  ) as Record<PivotArea, string[]>
  const next = { ...lists }
  const without = (area: PivotArea) => {
    if (next[area].includes(columnId)) {
      next[area] = next[area].filter((id) => id !== columnId)
    }
  }
  if (from && from !== to) without(from)
  if (to === "rows") without("columns")
  if (to === "columns") without("rows")
  if (to) next[to] = insert(next[to], columnId, index)
  if (next.rows !== lists.rows) grid.setGrouping(next.rows)
  if (next.columns !== lists.columns || next.values !== lists.values) {
    grid.setPivot((old) => ({
      ...old,
      columns: next.columns,
      values: next.values,
    }))
  }
}

const chipId = (area: PivotArea, columnId: string) => `${area}:${columnId}`

// Pointer drags hit what is under the pointer (a chip before its area); keyboard drags the nearest chip or empty area.
const collisionDetection: CollisionDetection = (args) => {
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

/** Builds a pivot: drag columns into row groups, column labels and values, and pick each value's Aggregation. */
export function DataGridPivotPanel<TData extends RowData = RowData>({
  grid: typedGrid,
  className,
  ...props
}: DataGridPivotPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  return (
    <div
      data-slot="data-grid-pivot-panel"
      className={cn("flex min-h-0 flex-col gap-3 p-3", className)}
      {...props}
    >
      <Subscribe
        source={grid.store}
        selector={(state) => ({
          grouping: state.grouping,
          pivot: state.pivot,
          columnAggregation: state.columnAggregation,
          columnOrder: state.columnOrder,
        })}
      >
        {() => <PivotPanelContent grid={grid} />}
      </Subscribe>
    </div>
  )
}

function PivotPanelContent({ grid }: { grid: AnyGrid }) {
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

  return (
    <>
      <label className="flex cursor-pointer items-center gap-2 font-medium">
        <Checkbox
          aria-label={text.pivotPanelMode}
          checked={grid.getIsPivotMode()}
          onCheckedChange={(checked) => grid.togglePivotMode(checked)}
        />
        <span aria-hidden>{text.pivotPanelMode}</span>
      </label>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={collisionDetection}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: text.pivotPanelMoveInstructions,
          },
        }}
        onDragStart={({ active }) => setActive(active)}
        onDragCancel={() => setActive(null)}
        onDragEnd={onDragEnd}
      >
        <div
          className="flex min-h-0 flex-col gap-3"
          // Escape cancels the drag, not the side panel.
          onKeyDown={(event) => {
            if (active && event.key === "Escape") event.stopPropagation()
          }}
        >
          <FieldList grid={grid} columns={columns} />
          {areas.map((area) => (
            <AreaList key={area} grid={grid} area={area} />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {active ? (
            <div className="rounded-md border border-border bg-background px-2 py-1 shadow-md">
              {name(active.data.current)}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </>
  )
}

function FieldList({ grid, columns }: { grid: AnyGrid; columns: AnyColumn[] }) {
  const text = grid.getText()
  const { setNodeRef } = useDroppable({
    id: "pivot-fields",
    data: { area: null } satisfies DropData,
  })
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-medium text-muted-foreground">
        {text.pivotPanelColumns}
      </h3>
      <ul
        ref={setNodeRef}
        aria-label={text.pivotPanelColumns}
        className="flex flex-col"
      >
        {columns.map((column) => (
          <FieldItem key={column.id} grid={grid} column={column} />
        ))}
      </ul>
    </div>
  )
}

function FieldItem({ grid, column }: { grid: AnyGrid; column: AnyColumn }) {
  const text = grid.getText()
  const label = columnLabel(column)
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } =
    useDraggable({
      id: `field:${column.id}`,
      data: { columnId: column.id, from: null } satisfies DragData,
    })
  const toggles: { area: PivotArea; label: string; icon: ReactNode }[] = [
    {
      area: "rows",
      label: text.pivotPanelGroupBy({ column: label }),
      icon: <Rows3Icon />,
    },
    {
      area: "columns",
      label: text.pivotPanelPivotBy({ column: label }),
      icon: <Columns3Icon />,
    },
    {
      area: "values",
      label: text.pivotPanelAddValue({ column: label }),
      icon: <SigmaIcon />,
    },
  ]
  return (
    <li
      ref={setNodeRef}
      data-slot="data-grid-pivot-panel-field"
      data-column-id={column.id}
      className={cn(
        "flex items-center gap-1 rounded-md",
        isDragging && "opacity-50"
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        tabIndex={-1}
        aria-label={text.pivotPanelDragColumn({ column: label })}
        className="flex size-6 flex-none cursor-grab items-center justify-center rounded-sm text-muted-foreground"
        onPointerDown={(event) => listeners?.onPointerDown?.(event)}
      >
        <GripVerticalIcon aria-hidden className="size-4" />
      </button>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {toggles.map((toggle) => {
        const pressed = areaIds(grid, toggle.area).includes(column.id)
        const disabled = toggle.area === "rows" && !column.getCanGroup()
        return (
          <button
            key={toggle.area}
            type="button"
            aria-label={toggle.label}
            aria-pressed={pressed}
            disabled={disabled}
            title={toggle.label}
            className="flex size-6 flex-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 aria-pressed:bg-primary/15 aria-pressed:text-foreground [&_svg]:size-3.5"
            onClick={() =>
              pressed
                ? placeColumn(grid, column.id, toggle.area, null)
                : placeColumn(grid, column.id, null, toggle.area)
            }
          >
            {toggle.icon}
          </button>
        )
      })}
    </li>
  )
}

function AreaList({ grid, area }: { grid: AnyGrid; area: PivotArea }) {
  const text = grid.getText()
  const label = areaLabel(grid, area)
  const ids = areaIds(grid, area)
  const { setNodeRef, isOver } = useDroppable({
    id: `area:${area}`,
    data: { area } satisfies DropData,
  })
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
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
          className="flex min-h-16 flex-col gap-1 rounded-md border border-dashed border-border p-1 data-over:border-primary"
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
  area: PivotArea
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
        "flex items-center gap-1 rounded-md bg-muted/60 pe-1",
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
        aria-label={text.pivotPanelMoveColumn({ column: label })}
        className="flex size-6 flex-none cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon aria-hidden className="size-4" />
      </button>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {area === "values" && options.length > 0 ? (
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
