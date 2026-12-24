"use client"

import { DndContext, DragOverlay } from "@dnd-kit/core"
import { SortableContext } from "@dnd-kit/sortable"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { ChevronDownIcon, GripVerticalIcon } from "lucide-react"
import { useId, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import { AreaList } from "@/components/data-grid/data-grid-panel-areas"
import type { AnyGrid } from "@/shared/panel-areas"
import {
  columnsPanelState,
  useColumnsPanel,
  useColumnsPanelItem,
  type ColumnsPanelItemProps,
} from "@/shared/use-columns-panel"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridColumnsPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
  /** Shows the Pivot Mode switch and the row group and value lists under the columns (default true). */
  grouping?: boolean
}

/** Lists every column to search, show or hide, and drag into a new order or into row groups and values. */
export const DataGridColumnsPanel = forwardRef(function DataGridColumnsPanel<
  TData extends RowData = RowData,
>({
  grid: typedGrid,
  grouping = true,
  className,
  ...props
}: DataGridColumnsPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  return (
    <div
      data-slot="data-grid-columns-panel"
      className={cn("flex min-h-0 flex-1 flex-col", className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={columnsPanelState}>
        {() => <ColumnsPanelContent grid={grid} grouping={grouping} />}
      </Subscribe>
    </div>
  )
})

function ColumnsPanelContent({
  grid,
  grouping,
}: {
  grid: AnyGrid
  grouping: boolean
}) {
  const panel = useColumnsPanel(grid, grouping)
  const { pivotMode, toggleGroups, toggleAll, search } = panel
  return (
    <DndContext {...panel.dndProps}>
      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        onKeyDown={panel.onKeyDown}
      >
        {pivotMode ? (
          <label className="flex h-12 flex-none cursor-pointer items-center gap-2 border-b border-border px-3 font-medium">
            <Switch
              aria-label={pivotMode.label}
              checked={pivotMode.checked}
              onCheckedChange={pivotMode.onChange}
            />
            <span aria-hidden>{pivotMode.label}</span>
          </label>
        ) : null}
        <div className="flex flex-none items-center gap-2 px-3 pt-3 pb-2">
          {toggleGroups ? <GroupToggle {...toggleGroups} /> : null}
          {toggleAll ? (
            <Checkbox
              aria-label={toggleAll.label}
              checked={toggleAll.checked}
              indeterminate={toggleAll.indeterminate}
              disabled={toggleAll.disabled}
              onCheckedChange={toggleAll.onChange}
            />
          ) : null}
          <Input
            type="search"
            aria-label={search.label}
            placeholder={search.label}
            className="min-w-0 flex-1"
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
          />
        </div>
        {panel.items.length ? (
          <SortableContext {...panel.sortable}>
            <ul
              aria-label={panel.listLabel}
              className="flex min-h-40 flex-1 basis-0 flex-col overflow-y-auto px-3 pb-2"
            >
              {panel.items.map((item) => (
                <ColumnItem key={item.row.key} {...item} />
              ))}
            </ul>
          </SortableContext>
        ) : (
          <p className="flex-1 px-3 py-1 text-muted-foreground">
            {panel.noMatches}
          </p>
        )}
        {panel.areas.map((area) => (
          <AreaList key={area} grid={grid} area={area} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {panel.draggedLabel === undefined ? null : (
          <div className="flex h-7 w-fit items-center gap-1 rounded-md border border-border bg-background pe-3 shadow-md">
            <GripVerticalIcon
              aria-hidden
              className="size-4 text-muted-foreground"
            />
            {panel.draggedLabel}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

function GroupToggle({
  label,
  expanded,
  onToggle,
}: {
  label: string
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      className="flex size-5 flex-none cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
      onClick={onToggle}
    >
      <ChevronDownIcon
        aria-hidden
        className={cn("size-4", !expanded && "-rotate-90 rtl:rotate-90")}
      />
    </button>
  )
}

function ColumnItem(props: ColumnsPanelItemProps) {
  const {
    label,
    isDragging,
    itemProps,
    toggle,
    needsSpacer,
    checkbox,
    handleProps,
  } = useColumnsPanelItem(props)
  const { onChange, ...checkboxProps } = checkbox
  return (
    <li
      {...itemProps}
      className={cn(
        "flex h-7 flex-none items-center gap-1.5",
        isDragging && "opacity-50"
      )}
    >
      {toggle ? (
        <GroupToggle {...toggle} />
      ) : needsSpacer ? (
        <span aria-hidden className="w-5 flex-none" />
      ) : null}
      <PanelCheckbox
        label={label}
        {...checkboxProps}
        onCheckedChange={onChange}
      >
        <button
          {...handleProps}
          className="flex size-6 flex-none cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:invisible"
        >
          <GripVerticalIcon aria-hidden className="size-4" />
        </button>
      </PanelCheckbox>
    </li>
  )
}

function PanelCheckbox({
  label,
  checked,
  indeterminate,
  disabled,
  onCheckedChange,
  children,
}: {
  label: string
  checked: boolean
  indeterminate?: boolean
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
  children: ReactNode
}) {
  const id = useId()
  return (
    <>
      <Checkbox
        id={id}
        aria-label={label}
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      {children}
      <label
        htmlFor={id}
        className={cn("min-w-0 flex-1 truncate", !disabled && "cursor-pointer")}
      >
        {label}
      </label>
    </>
  )
}
