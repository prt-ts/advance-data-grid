"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import { FunnelIcon, ListFilterIcon, PlusIcon, XIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import type { AdvancedFilterModel } from "@/headless/advanced-filter"
import type { DataGridInstance } from "@/headless/features"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  getConditionEditor,
  getGroupEditor,
  pathKey,
  useAdvancedFilter,
  type ConditionEditorProps,
  type GroupEditorProps,
} from "@/shared/use-advanced-filter"
import { useGridProp } from "@/shared/use-grid-prop"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridAdvancedFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

/** The Advanced Filter builder; changes apply as the user edits. */
export const DataGridAdvancedFilter = forwardRef(
  function DataGridAdvancedFilter<TData extends RowData = RowData>({
    grid: gridProp,
    ...props
  }: DataGridAdvancedFilterProps<TData>) {
    const grid = useGridProp(gridProp, "DataGridAdvancedFilter")
    return (
      <Subscribe source={grid.atoms.advancedFilter}>
        {(model) => <Builder grid={grid} model={model} {...props} />}
      </Subscribe>
    )
  }
)

const Builder = forwardRef(function Builder({
  grid,
  model,
  className,
  ref,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  grid: AnyDataGrid
  model: AdvancedFilterModel | null
}) {
  const { containerRef, rootGroup, clear } = useAdvancedFilter(grid, model, ref)
  return (
    <div
      ref={containerRef}
      data-slot="data-grid-advanced-filter"
      className={cn("flex flex-col gap-3", className)}
      {...props}
    >
      <GroupEditor {...rootGroup} />
      <Button
        variant="ghost"
        size="sm"
        className="self-end"
        disabled={clear.disabled}
        onClick={clear.onClick}
      >
        {clear.label}
      </Button>
    </div>
  )
})

interface SelectField {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

function SelectFieldControl({
  field: { label, value, options, onChange },
  ...props
}: {
  field: SelectField
  className: string
  "data-advanced-filter-focus"?: string
}) {
  return (
    <NativeSelect
      aria-label={label}
      size="sm"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    >
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

function GroupEditor(props: GroupEditorProps) {
  const { path, label, onRemove } = props
  const { join, removeLabel, emptyText, children, addCondition, addGroup } =
    getGroupEditor(props)
  return (
    <div
      role="group"
      aria-label={label}
      data-advanced-filter-path={pathKey(path)}
      className={cn(
        "flex flex-col gap-2",
        path.length > 0 && "rounded-md border border-border p-2 ps-3"
      )}
    >
      <div className="flex items-center gap-2">
        <SelectFieldControl field={join} className="w-32" />
        {onRemove ? (
          <Button
            variant="ghost"
            size="sm"
            className="ms-auto"
            onClick={onRemove}
          >
            <XIcon aria-hidden="true" />
            {removeLabel}
          </Button>
        ) : null}
      </div>
      {children.length === 0 ? (
        <p className="text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {children.map((child, index) => (
            <li key={index}>
              {child.kind === "group" ? (
                <GroupEditor {...child.props} />
              ) : (
                <ConditionEditor {...child.props} />
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          data-advanced-filter-focus="add"
          disabled={addCondition.disabled}
          onClick={addCondition.onClick}
        >
          <PlusIcon aria-hidden="true" />
          {addCondition.label}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={addGroup.disabled}
          onClick={addGroup.onClick}
        >
          <PlusIcon aria-hidden="true" />
          {addGroup.label}
        </Button>
      </div>
    </div>
  )
}

function ConditionEditor(props: ConditionEditorProps) {
  const { path, label, onRemove } = props
  const { column, operator, inputs, removeLabel } = getConditionEditor(props)
  return (
    <div
      role="group"
      aria-label={label}
      data-advanced-filter-path={pathKey(path)}
      className="flex flex-wrap items-center gap-2"
    >
      <SelectFieldControl
        field={column}
        className="w-36"
        data-advanced-filter-focus="column"
      />
      <SelectFieldControl field={operator} className="w-40" />
      {inputs.map((input) => (
        <Input
          key={input.label}
          aria-label={input.label}
          type={input.type}
          className="h-7 w-32"
          value={input.value}
          onChange={(event) => input.onChange(event.target.value)}
        />
      ))}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={removeLabel}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
}

export interface DataGridAdvancedFilterButtonProps<
  TData extends RowData = RowData,
> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Replaces the popup's content; the Advanced Filter builder by default. */
  children?: ReactNode
  /** Shows only the icon, with the label in a tooltip. */
  iconOnly?: boolean
  className?: string
}

/** A button, marked while the Advanced Filter filters rows, that opens the builder. */
export function DataGridAdvancedFilterButton<TData extends RowData = RowData>({
  grid: gridProp,
  children,
  iconOnly = false,
  className,
}: DataGridAdvancedFilterButtonProps<TData>) {
  const grid = useGridProp(gridProp, "DataGridAdvancedFilterButton")
  return (
    <Subscribe source={grid.atoms.advancedFilter}>
      {() => {
        const text = grid.getText()
        const filtered = grid.getIsAdvancedFiltered()
        const Icon = filtered ? FunnelIcon : ListFilterIcon
        const label = filtered
          ? text.advancedFilterFiltered
          : text.advancedFilter
        const trigger = (
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size={iconOnly ? "icon" : "default"}
                aria-label={label}
                data-filtered={filtered || undefined}
                data-slot="data-grid-advanced-filter-button"
                className={cn("data-filtered:text-primary", className)}
              />
            }
          >
            <Icon
              aria-hidden="true"
              className={cn(filtered && "fill-current")}
            />
            {iconOnly ? null : text.advancedFilter}
          </PopoverTrigger>
        )
        return (
          <Popover>
            {iconOnly ? (
              <Tooltip>
                <TooltipTrigger render={trigger} />
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ) : (
              trigger
            )}
            <PopoverContent
              aria-label={text.advancedFilter}
              align={iconOnly ? "end" : "start"}
              className="w-auto max-w-[calc(100vw-2rem)] p-3"
            >
              {children ?? <DataGridAdvancedFilter grid={grid} />}
            </PopoverContent>
          </Popover>
        )
      }}
    </Subscribe>
  )
}
