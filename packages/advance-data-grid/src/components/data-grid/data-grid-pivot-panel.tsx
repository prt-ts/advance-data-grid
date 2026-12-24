"use client"

import { DndContext, DragOverlay } from "@dnd-kit/core"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { GripVerticalIcon } from "lucide-react"

import {
  pivotAreas,
  selectPivotPanelState,
  usePivotField,
  usePivotFields,
  usePivotPanel,
  type AnyColumn,
  type AnyGrid,
  type DataGridPivotPanelProps,
} from "@/shared/panel-areas"
import {
  areaIcons,
  AreaList,
} from "@/components/data-grid/data-grid-panel-areas"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridPivotPanelProps } from "@/shared/panel-areas"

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
      <Subscribe source={grid.store} selector={selectPivotPanelState}>
        {() => <PivotPanelContent grid={grid} />}
      </Subscribe>
    </div>
  )
})

function PivotPanelContent({ grid }: { grid: AnyGrid }) {
  const text = grid.getText()
  const { columns, dndProps, draggedLabel, onKeyDown } = usePivotPanel(grid)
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
      <DndContext {...dndProps}>
        <div className="flex min-h-0 flex-col" onKeyDown={onKeyDown}>
          <FieldList grid={grid} columns={columns} />
          {pivotAreas.map((area) => (
            <AreaList key={area} grid={grid} area={area} />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {draggedLabel === undefined ? null : (
            <div className="rounded-md border border-border bg-background px-2 py-1 shadow-md">
              {draggedLabel}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  )
}

function FieldList({ grid, columns }: { grid: AnyGrid; columns: AnyColumn[] }) {
  const { label, listProps } = usePivotFields(grid)
  return (
    <div className="flex flex-col gap-1 border-t border-border px-3 py-2.5">
      <h3 className="font-medium">{label}</h3>
      <ul {...listProps} className="flex flex-col">
        {columns.map((column) => (
          <FieldItem key={column.id} grid={grid} column={column} />
        ))}
      </ul>
    </div>
  )
}

function FieldItem({ grid, column }: { grid: AnyGrid; column: AnyColumn }) {
  const { label, isDragging, fieldProps, handleProps, toggles } = usePivotField(
    grid,
    column
  )
  return (
    <li
      {...fieldProps}
      className={cn(
        "flex items-center gap-1 rounded-md",
        isDragging && "opacity-50"
      )}
    >
      <button
        {...handleProps}
        className="flex size-6 flex-none cursor-grab items-center justify-center rounded-sm text-muted-foreground"
      >
        <GripVerticalIcon aria-hidden className="size-4" />
      </button>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {toggles.map(({ area, toggleProps }) => {
        const Icon = areaIcons[area]
        return (
          <button
            key={area}
            {...toggleProps}
            className="flex size-6 flex-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 aria-pressed:bg-primary/15 aria-pressed:text-foreground [&_svg]:size-3.5"
          >
            <Icon />
          </button>
        )
      })}
    </li>
  )
}
