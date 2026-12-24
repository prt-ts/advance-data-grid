"use client"

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type DragEndEvent,
  type Over,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  Columns3Icon,
  GripVerticalIcon,
  Rows3Icon,
  SigmaIcon,
} from "lucide-react"
import { useId, useState, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import { columnLabel } from "@/shared/column-label"
import { AreaList } from "@/components/data-grid/data-grid-panel-areas"
import {
  areaIds,
  areaLabel,
  collisionDetection,
  keyboardCodes,
  placeColumn,
  type AnyColumn,
  type AnyGrid,
  type DragData,
  type DropData,
  type PanelArea,
} from "@/shared/panel-areas"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridPivotPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

const areas: PanelArea[] = ["rows", "columns", "values"]

/** Builds a pivot: drag columns into row groups, column labels and values, and pick each value's Aggregation. */
export const DataGridPivotPanel = forwardRef(function DataGridPivotPanel<
  TData extends RowData = RowData,
>({ grid: typedGrid, className, ...props }: DataGridPivotPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  return (
    <div
      data-slot="data-grid-pivot-panel"
      className={cn("flex min-h-0 flex-col", className)}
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
})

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
      <label className="flex h-12 flex-none cursor-pointer items-center gap-2 px-3 font-medium">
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
          className="flex min-h-0 flex-col"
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
    <div className="flex flex-col gap-1 border-t border-border px-3 py-2.5">
      <h3 className="font-medium">{text.pivotPanelColumns}</h3>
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
  const toggles: { area: PanelArea; label: string; icon: ReactNode }[] = [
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
