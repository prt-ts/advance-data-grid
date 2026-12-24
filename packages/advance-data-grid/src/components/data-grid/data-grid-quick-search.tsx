"use client"

import type { RowData } from "@tanstack/react-table"
import { SearchIcon } from "lucide-react"
import { useContext, useEffect, useState, type ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { GridContext } from "@/components/data-grid/data-grid-context"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { getQuickSearch } from "@/headless/quick-search-feature"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridQuickSearchProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "type"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Milliseconds to wait after typing before the rows are filtered. */
  debounceMs?: number
}

/** A search box that filters rows across every searchable column. */
export const DataGridQuickSearch = forwardRef(function DataGridQuickSearch<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  debounceMs = 150,
  className,
  onChange,
  ...props
}: DataGridQuickSearchProps<TData>) {
  const contextGrid = useContext(GridContext)
  const grid = (gridProp ?? contextGrid) as DataGridInstance<
    RowData,
    unknown
  > | null
  if (!grid) {
    throw new Error(
      "DataGridQuickSearch needs a grid prop outside <DataGridRoot>."
    )
  }
  const external = getQuickSearch(grid)
  const [text, setText] = useState(external)
  const [synced, setSynced] = useState(external)
  if (external !== synced) {
    setSynced(external)
    setText(external)
  }

  useEffect(() => {
    if (text === synced) return
    const timer = setTimeout(
      () => grid.setGlobalFilter(text === "" ? undefined : text),
      debounceMs
    )
    return () => clearTimeout(timer)
  }, [text, synced, grid, debounceMs])

  return (
    <div
      data-slot="data-grid-quick-search"
      className={cn("relative w-full max-w-xs", className)}
    >
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={grid.getText().quickSearch}
        placeholder={grid.getText().quickSearchPlaceholder}
        className="pl-8"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          onChange?.(event)
        }}
        {...props}
      />
    </div>
  )
})
