"use client"

import type { RowData } from "@tanstack/react-table"
import { FunnelIcon, ListFilterIcon } from "lucide-react"
import type { ReactNode } from "react"

import type { GridColumn, GridHeader } from "@/headless/features"
import { DataGridConditionFilter } from "@/components/data-grid/data-grid-condition-filter"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface DataGridHeaderFilterProps<TData extends RowData = RowData> {
  header: GridHeader<TData>
  /** Replaces the popup's content; the Condition Filter by default. */
  children?: ReactNode
  className?: string
}

export function columnLabel<TData extends RowData>(column: GridColumn<TData>) {
  const header = column.columnDef.header
  return typeof header === "string" ? header : column.id
}

/** The header's filter button, marked while the column is filtered, and its popup. */
export function DataGridHeaderFilter<TData extends RowData = RowData>({
  header,
  children,
  className,
}: DataGridHeaderFilterProps<TData>) {
  const column = header.column
  const label = `Filter ${columnLabel(column)}`
  const filtered = column.getIsFiltered()
  const Icon = filtered ? FunnelIcon : ListFilterIcon
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={filtered ? `${label} (filtered)` : label}
            data-filtered={filtered || undefined}
            data-slot="data-grid-header-filter"
            className={cn(
              "text-muted-foreground data-filtered:text-primary",
              className
            )}
          />
        }
      >
        <Icon aria-hidden="true" className={cn(filtered && "fill-current")} />
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        align="start"
        className="w-64 p-3"
        onPointerDown={(event) => event.stopPropagation()}
      >
        {children ?? <DataGridConditionFilter column={column} />}
      </PopoverContent>
    </Popover>
  )
}
