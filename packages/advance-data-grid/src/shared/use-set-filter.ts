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
} from "react"

import type { GridColumn } from "@/headless/features"
import type { DataGridText } from "@/headless/grid-text"
import {
  isSetFilterModel,
  type SetFilterEntry,
  type SetFilterValue,
} from "@/headless/set-filter"

/** The Set Filter of a column: its values, which are kept, and the ones in view. */
export function useSetFilter<TData extends RowData>({
  column,
  entryHeight,
  visibleEntries,
}: {
  column: GridColumn<TData>
  entryHeight: number
  visibleEntries: number
}) {
  const grid = column.table
  const text: DataGridText = grid.getText()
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

  return {
    text,
    valuesState,
    retry: () => column.retrySetFilterValues(),
    search,
    setSearch,
    hasMatches: matched.length > 0,
    selectAll: {
      label: text.setFilterSelectAll,
      checked: keptMatches === matched.length,
      indeterminate: keptMatches > 0 && keptMatches < matched.length,
      onCheckedChange: toggleMatched,
      style: { height: entryHeight },
    },
    listProps: {
      ref: scrollRef,
      role: "group",
      "aria-label": text.setFilterValues,
      style: {
        maxHeight: entryHeight * visibleEntries,
        height: Math.min(matched.length, visibleEntries) * entryHeight,
        overflow: "auto",
        overscrollBehavior: "contain",
      },
    } as const,
    contentStyle: {
      position: "relative",
      width: "100%",
      height: virtualizer.getTotalSize(),
    } as const,
    rows: virtualizer.getVirtualItems().map((item) => {
      const entry = matched[item.index]!
      return {
        key: item.key,
        label: labelOf(entry),
        count: entry.count,
        countId: `${id}-${item.index}`,
        checked: isKept(entry.value),
        onCheckedChange: (checked: boolean) => toggle(entry.value, checked),
        style: {
          position: "absolute",
          insetInline: 0,
          top: 0,
          height: entryHeight,
          transform: `translateY(${item.start}px)`,
        } as const,
      }
    }),
  }
}
