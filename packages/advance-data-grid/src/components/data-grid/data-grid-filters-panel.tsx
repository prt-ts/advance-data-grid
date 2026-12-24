"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import { XIcon } from "lucide-react"
import { useId, useState, type ComponentProps, type ReactNode } from "react"

import { isColumnFilterActive } from "@/headless/condition-filter-feature"
import type { DataGridInstance, GridColumn } from "@/headless/features"
import { DataGridAdvancedFilter } from "@/components/data-grid/data-grid-advanced-filter"
import { DataGridColumnFilter } from "@/components/data-grid/data-grid-column-filter"
import { columnLabel } from "@/components/data-grid/data-grid-dnd"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { getQuickSearch } from "@/headless/quick-search-feature"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridFiltersPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

type AnyGrid = DataGridInstance<RowData, unknown>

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
      <Subscribe
        source={grid.store}
        selector={(state) => ({
          columnFilters: state.columnFilters,
          globalFilter: state.globalFilter,
          advancedFilter: state.advancedFilter,
        })}
      >
        {() => <FilterList grid={grid as unknown as AnyGrid} />}
      </Subscribe>
    </div>
  )
})

function FilterList({ grid }: { grid: AnyGrid }) {
  const text = grid.getText()
  // Columns opened or edited here stay listed while their filter is incomplete.
  const [kept, setKept] = useState<string[]>([])
  const active = grid.atoms.columnFilters
    .get()
    .filter((filter) => {
      const column = grid.getColumn(filter.id)
      return column && isColumnFilterActive(column, filter.value)
    })
    .map((filter) => filter.id)
  const listed = [...kept, ...active.filter((id) => !kept.includes(id))]
    .map((id) => grid.getColumn(id))
    .filter((column): column is GridColumn<RowData> => !!column)
  const keep = (columnId: string) => {
    if (kept.includes(columnId)) return
    setKept(
      listed.some((column) => column.id === columnId)
        ? listed.map((column) => column.id)
        : [...listed.map((column) => column.id), columnId]
    )
  }
  const addable = grid
    .getAllLeafColumns()
    .filter(
      (column) =>
        column.getHasFilterUI() && !listed.some(({ id }) => id === column.id)
    )
  const search = getQuickSearch(grid)
  const advanced = !!grid.atoms.advancedFilter.get()?.children.length
  const hasFilters = listed.length > 0 || search !== "" || advanced

  return (
    <>
      <div className="flex items-center gap-2">
        <NativeSelect
          aria-label={text.filtersPanelAdd}
          size="sm"
          className="min-w-0 flex-1"
          value=""
          disabled={addable.length === 0}
          onChange={(event) => {
            if (event.target.value) keep(event.target.value)
          }}
        >
          <NativeSelectOption value="">
            {text.filtersPanelAddPlaceholder}
          </NativeSelectOption>
          {addable.map((column) => (
            <NativeSelectOption key={column.id} value={column.id}>
              {columnLabel(column)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {hasFilters ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={text.clearFilters}
                />
              }
              onClick={() => {
                setKept([])
                grid.clearAllFilters()
              }}
            >
              <XIcon />
            </TooltipTrigger>
            <TooltipContent>{text.clearFilters}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      {!hasFilters ? (
        <p className="text-muted-foreground">{text.filtersPanelEmpty}</p>
      ) : null}
      {search !== "" ? (
        <FilterEntry
          label={text.filtersPanelQuickSearch}
          clearLabel={text.clearQuickSearch}
          onClear={() => grid.setGlobalFilter(undefined)}
        >
          <p className="truncate text-muted-foreground">“{search}”</p>
        </FilterEntry>
      ) : null}
      {advanced ? (
        <FilterEntry
          label={text.advancedFilter}
          clearLabel={text.clearAdvancedFilter}
          onClear={() => grid.resetAdvancedFilter(true)}
        >
          <DataGridAdvancedFilter grid={grid} />
        </FilterEntry>
      ) : null}
      {listed.map((column) => {
        const label = columnLabel(column)
        return (
          <FilterEntry
            key={column.id}
            label={label}
            clearLabel={text.clearColumnFilter({ column: label })}
            onFocus={() => keep(column.id)}
            onClear={() => {
              setKept((ids) => ids.filter((id) => id !== column.id))
              column.setFilterValue(undefined)
            }}
          >
            <DataGridColumnFilter column={column} />
          </FilterEntry>
        )
      })}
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
