"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties } from "react"

import type { GridColumn } from "@/headless/features"
import { useSetFilter } from "@/shared/use-set-filter"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridSetFilterProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children"> {
  column: GridColumn<TData>
  /** Height of one entry in pixels; the list draws only the entries in view. */
  entryHeight?: number
  /** How many entries show before the list scrolls. */
  visibleEntries?: number
}

/** The Set Filter for one column: tick the values to keep; changes apply at once. */
export const DataGridSetFilter = forwardRef(function DataGridSetFilter<
  TData extends RowData = RowData,
>({
  column,
  entryHeight = 28,
  visibleEntries = 8,
  className,
  ...props
}: DataGridSetFilterProps<TData>) {
  const filter = useSetFilter({ column, entryHeight, visibleEntries })
  const { text, valuesState, search, setSearch } = filter

  return (
    <div
      data-slot="data-grid-set-filter"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    >
      <Input
        type="search"
        aria-label={text.setFilterSearch}
        placeholder={text.setFilterSearch}
        className="h-7"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {valuesState === "loading" ? (
        <p
          aria-live="polite"
          aria-busy="true"
          data-slot="data-grid-set-filter-loading"
          className="px-1 py-2 text-sm text-muted-foreground"
        >
          {text.setFilterLoading}
        </p>
      ) : valuesState === "failed" ? (
        <div
          data-slot="data-grid-set-filter-error"
          className="flex items-center justify-between gap-2 px-1 py-1 text-sm text-destructive"
        >
          <span role="alert">{text.setFilterLoadFailed}</span>
          <Button variant="outline" size="xs" onClick={filter.retry}>
            {text.setFilterRetry}
          </Button>
        </div>
      ) : filter.hasMatches ? (
        <>
          <SetFilterEntryRow {...filter.selectAll} />
          <div {...filter.listProps}>
            <div style={filter.contentStyle}>
              {filter.rows.map(({ key, ...row }) => (
                <SetFilterEntryRow key={key} {...row} />
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="px-1 py-2 text-sm text-muted-foreground">
          {text.setFilterNoMatches}
        </p>
      )}
    </div>
  )
})

function SetFilterEntryRow({
  label,
  count,
  countId,
  checked,
  indeterminate,
  onCheckedChange,
  style,
}: {
  label: string
  count?: number
  countId?: string
  checked: boolean
  indeterminate?: boolean
  onCheckedChange: (checked: boolean) => void
  style?: CSSProperties
}) {
  return (
    <label
      className="flex cursor-pointer items-center gap-2 rounded-sm px-1 text-sm hover:bg-accent"
      style={style}
    >
      <Checkbox
        aria-label={label}
        aria-describedby={countId}
        checked={checked && !indeterminate}
        indeterminate={indeterminate}
        onCheckedChange={(next) => onCheckedChange(next)}
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count === undefined ? null : (
        <span
          id={countId}
          className="text-xs text-muted-foreground tabular-nums"
        >
          {count}
        </span>
      )}
    </label>
  )
}
