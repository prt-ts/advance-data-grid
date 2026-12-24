"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import { XIcon } from "lucide-react"
import { useId, type ComponentProps, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import { DataGridAdvancedFilter } from "@/components/data-grid/data-grid-advanced-filter"
import { DataGridColumnFilter } from "@/components/data-grid/data-grid-column-filter"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { filtersPanelState, useFiltersPanel } from "@/shared/use-filters-panel"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridFiltersPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

/** Lists the active filters, each with its column's filter UI and a clear button. */
export const DataGridFiltersPanel = forwardRef(function DataGridFiltersPanel<
  TData extends RowData = RowData,
>({ grid, className, ...props }: DataGridFiltersPanelProps<TData>) {
  return (
    <div
      data-slot="data-grid-filters-panel"
      className={cn("flex min-h-0 flex-col gap-3 p-3", className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={filtersPanelState}>
        {() => <FilterList grid={grid as unknown as AnyDataGrid} />}
      </Subscribe>
    </div>
  )
})

function FilterList({ grid }: { grid: AnyDataGrid }) {
  const { add, clearAll, emptyText, search, advanced, columns } =
    useFiltersPanel(grid)
  return (
    <>
      <div className="flex items-center gap-2">
        <NativeSelect
          aria-label={add.label}
          size="sm"
          className="min-w-0 flex-1"
          value=""
          disabled={add.disabled}
          onChange={(event) => add.onChange(event.target.value)}
        >
          {add.options.map(({ value, label }) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {clearAll ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={clearAll.label}
                />
              }
              onClick={clearAll.onClick}
            >
              <XIcon />
            </TooltipTrigger>
            <TooltipContent>{clearAll.label}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      {emptyText ? <p className="text-muted-foreground">{emptyText}</p> : null}
      {search ? (
        <FilterEntry {...search}>
          <p className="truncate text-muted-foreground">“{search.query}”</p>
        </FilterEntry>
      ) : null}
      {advanced ? (
        <FilterEntry {...advanced}>
          <DataGridAdvancedFilter grid={grid} />
        </FilterEntry>
      ) : null}
      {columns.map(({ column, entry }) => (
        <FilterEntry key={column.id} {...entry}>
          <DataGridColumnFilter column={column} />
        </FilterEntry>
      ))}
    </>
  )
}

function FilterEntry({
  label,
  clearLabel,
  onClear,
  onFocus,
  children,
}: {
  label: string
  clearLabel: string
  onClear: () => void
  onFocus?: () => void
  children: ReactNode
}) {
  const id = useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="data-grid-filters-panel-entry"
      className="flex flex-col gap-2 border-t border-border pt-3"
      onFocusCapture={onFocus}
    >
      <div className="flex items-center gap-2">
        <span id={id} className="min-w-0 flex-1 truncate font-medium">
          {label}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={clearLabel}
          onClick={onClear}
        >
          <XIcon />
        </Button>
      </div>
      {children}
    </div>
  )
}
