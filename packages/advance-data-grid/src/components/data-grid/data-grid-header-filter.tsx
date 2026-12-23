"use client"

import type { RowData } from "@tanstack/react-table"
import { FunnelIcon, ListFilterIcon } from "lucide-react"
import { useRef, type ReactNode } from "react"

import type { GridColumn, GridHeader } from "@/headless/features"
import { DataGridColumnFilter } from "@/components/data-grid/data-grid-column-filter"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface DataGridHeaderFilterProps<TData extends RowData = RowData> {
  header: GridHeader<TData>
  /** Replaces the popup's content; the column's filter UI (`filterUI`, Set or Condition Filter) by default. */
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
  const text = column.table.getText()
  const label = text.columnFilter({ column: columnLabel(column) })
  const filtered = column.getIsFiltered()
  const Icon = filtered ? FunnelIcon : ListFilterIcon
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            ref={trigger}
            // Out of the tab order: Alt+ArrowDown on the focused header opens it.
            tabIndex={-1}
            variant="ghost"
            size="icon-xs"
            aria-label={
              filtered
                ? text.columnFilterFiltered({ column: columnLabel(column) })
                : label
            }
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
        finalFocus={(closeType) =>
          closeType === "keyboard"
            ? (trigger.current?.closest<HTMLElement>('[role="columnheader"]') ??
              true)
            : // Don't take focus back from another popup opened by the same press.
              document.activeElement === document.body
        }
        onPointerDown={(event) => event.stopPropagation()}
      >
        {children ?? <DataGridColumnFilter column={column} />}
      </PopoverContent>
    </Popover>
  )
}
