"use client"

import { SortableContext } from "@dnd-kit/sortable"
import {
  Columns3Icon,
  GripVerticalIcon,
  Rows3Icon,
  SigmaIcon,
  XIcon,
} from "lucide-react"

import {
  usePanelArea,
  usePanelChip,
  type AnyColumn,
  type AnyGrid,
  type PanelArea,
} from "@/shared/panel-areas"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

export const areaIcons = {
  rows: Rows3Icon,
  columns: Columns3Icon,
  values: SigmaIcon,
  aggregations: SigmaIcon,
}

export function AreaList({ grid, area }: { grid: AnyGrid; area: PanelArea }) {
  const { label, columns, empty, emptyLabel, sortable, listProps } =
    usePanelArea(grid, area)
  const Icon = areaIcons[area]
  return (
    <div
      data-slot="data-grid-panel-section"
      className="flex flex-col gap-2 border-t border-border px-3 py-2.5"
    >
      <h3 className="flex items-center gap-2 font-medium [&_svg]:size-4">
        <Icon aria-hidden />
        {label}
      </h3>
      <SortableContext {...sortable}>
        <ul
          {...listProps}
          className={cn(
            "flex flex-col gap-1.5 rounded-md border border-dashed data-over:border-primary",
            // room under the chips to drop at the end
            empty
              ? "min-h-14 items-center justify-center border-border"
              : "border-transparent pb-3"
          )}
        >
          {columns.map((column) => (
            <AreaChip key={column.id} grid={grid} area={area} column={column} />
          ))}
          {empty ? (
            <li aria-hidden className="px-2 py-1 text-xs text-muted-foreground">
              {emptyLabel}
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
  const {
    label,
    isDragging,
    chipProps,
    handleProps,
    aggregation,
    removeProps,
  } = usePanelChip(grid, area, column)
  return (
    <li
      {...chipProps}
      className={cn(
        "flex items-center gap-1 rounded-full border border-border bg-muted px-1.5 py-0.5",
        isDragging && "opacity-50"
      )}
    >
      <button
        {...handleProps}
        className="flex size-6 flex-none cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <GripVerticalIcon aria-hidden className="size-4" />
      </button>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {aggregation ? (
        <NativeSelect
          size="sm"
          aria-label={aggregation.label}
          value={aggregation.value}
          onChange={(event) => aggregation.onChange(event.target.value)}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {aggregation.options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ) : null}
      <button
        type="button"
        {...removeProps}
        className="flex size-5 flex-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-3"
      >
        <XIcon aria-hidden />
      </button>
    </li>
  )
}
