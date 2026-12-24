"use client"

import type { RowData } from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  useDeferredValue,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
} from "react"

import type { GridColumn } from "@/headless/features"
import {
  isSetFilterModel,
  type SetFilterEntry,
  type SetFilterValue,
} from "@/headless/set-filter"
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
  const grid = column.table
  const text = grid.getText()
  useSyncExternalStore(
    grid.subscribeSetFilterValues,
    grid.getSetFilterValuesVersion,
    grid.getSetFilterValuesVersion
  )
  const entries = column.getSetFilterEntries()
  const valuesState = column.getSetFilterValuesState()
  const [search, setSearch] = useState("")
  const query = useDeferredValue(search).trim().toLowerCase()
  const labelOf = (entry: SetFilterEntry) =>
    entry.value === null ? text.setFilterBlank : entry.label

  const matched = useMemo(
    () =>
      query
        ? entries.filter((entry) =>
            labelOf(entry).toLowerCase().includes(query)
          )
        : entries,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- labelOf only reads text
    [entries, query, text]
  )

  const filterValue = column.getFilterValue()
  const kept = isSetFilterModel(filterValue)
    ? new Set<SetFilterValue>(filterValue.values)
    : undefined
  const isKept = (value: SetFilterValue) => !kept || kept.has(value)
  const keptMatches = matched.filter((entry) => isKept(entry.value)).length

  function apply(next: Set<SetFilterValue>) {
    const known = new Set(entries.map((entry) => entry.value))
    const hidden = kept ? [...kept].filter((value) => !known.has(value)) : []
    column.setFilterValue(
      entries.every((entry) => next.has(entry.value))
        ? undefined
        : {
            kind: "set",
            values: [
              ...entries
                .filter((entry) => next.has(entry.value))
                .map((entry) => entry.value),
              ...hidden,
            ],
          }
    )
  }

  function currentlyKept() {
    return new Set(kept ?? entries.map((entry) => entry.value))
  }

  function toggle(value: SetFilterValue, checked: boolean) {
    const next = currentlyKept()
    if (checked) next.add(value)
    else next.delete(value)
    apply(next)
  }

  function toggleMatched(checked: boolean) {
    const next = currentlyKept()
    for (const entry of matched) {
      if (checked) next.add(entry.value)
      else next.delete(entry.value)
    }
    apply(next)
  }

  const scrollRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns mutable instances
  const virtualizer = useVirtualizer({
    count: matched.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => entryHeight,
    overscan: 4,
    initialRect: { width: 0, height: entryHeight * visibleEntries },
  })
  const id = useId()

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
          <Button
            variant="outline"
            size="xs"
            onClick={() => column.retrySetFilterValues()}
          >
            {text.setFilterRetry}
          </Button>
        </div>
      ) : matched.length ? (
        <>
          <SetFilterEntryRow
            label={text.setFilterSelectAll}
            checked={keptMatches === matched.length}
            indeterminate={keptMatches > 0 && keptMatches < matched.length}
            onCheckedChange={toggleMatched}
            style={{ height: entryHeight }}
          />
          <div
            ref={scrollRef}
            role="group"
            aria-label={text.setFilterValues}
            className="overflow-auto overscroll-contain"
            style={{
              maxHeight: entryHeight * visibleEntries,
              height: Math.min(matched.length, visibleEntries) * entryHeight,
            }}
          >
            <div
              className="relative w-full"
              style={{ height: virtualizer.getTotalSize() }}
            >
              {virtualizer.getVirtualItems().map((item) => {
                const entry = matched[item.index]!
                return (
                  <SetFilterEntryRow
                    key={item.key}
                    label={labelOf(entry)}
                    count={entry.count}
                    countId={`${id}-${item.index}`}
                    checked={isKept(entry.value)}
                    onCheckedChange={(checked) => toggle(entry.value, checked)}
                    className="absolute inset-x-0 top-0"
                    style={{
                      height: entryHeight,
                      transform: `translateY(${item.start}px)`,
                    }}
                  />
                )
              })}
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
  className,
  style,
}: {
  label: string
  count?: number
  countId?: string
  checked: boolean
  indeterminate?: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
  style?: CSSProperties
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-sm px-1 text-sm hover:bg-accent",
        className
      )}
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
