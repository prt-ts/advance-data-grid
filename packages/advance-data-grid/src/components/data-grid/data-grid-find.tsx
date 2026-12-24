"use client"

import type { RowData } from "@tanstack/react-table"
import { ChevronDownIcon, ChevronUpIcon, SearchIcon, XIcon } from "lucide-react"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
} from "react"

import type { DataGridFeatures, GridCell } from "@/headless/features"
import type { FindMatch } from "@/headless/find-feature"
import {
  useGridContext,
  useLayoutContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

type AnyMatch = FindMatch<DataGridFeatures, RowData>

function subscribeFind(grid: AnyDataGrid, listener: () => void) {
  const subscriptions = [
    grid.atoms.find.subscribe(() => listener()),
    grid.atoms.cellSelection.subscribe(() => listener()),
  ]
  return () => subscriptions.forEach((item) => item.unsubscribe())
}

// Re-renders a cell only when its own find highlight changes.
export function useFindMatch<TData extends RowData>(cell: GridCell<TData>) {
  const grid = cell.table as unknown as AnyDataGrid
  const subscribe = sharedSubscribe(grid.atoms, "find", "cellSelection")
  const snapshot = () => cell.getFindMatch()
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export interface DataGridFindProps extends ComponentProps<"div"> {
  /** Milliseconds to wait after typing before matches update. */
  debounceMs?: number
}

/** The find bar that Ctrl/Cmd+F opens in the grid: highlights matches and steps through them. */
export const DataGridFind = forwardRef(function DataGridFind({
  debounceMs = 150,
  className,
  ...props
}: DataGridFindProps) {
  const grid = useGridContext("DataGridFind")
  const layout = useLayoutContext("DataGridFind")
  const inputRef = useRef<HTMLInputElement>(null)
  const focusInput = useRef(false)
  const subscribe = useCallback(
    (listener: () => void) => subscribeFind(grid, listener),
    [grid]
  )
  const readState = () => grid.atoms.find.get()
  const readIndex = () => grid.getFindMatchIndex()
  const state = useSyncExternalStore(subscribe, readState, readState)
  const matchIndex = useSyncExternalStore(subscribe, readIndex, readIndex)
  const [text, setText] = useState(state.query)
  const [synced, setSynced] = useState(state.query)
  if (state.query !== synced) {
    setSynced(state.query)
    setText(state.query)
  }

  const gridElement = () =>
    layout.rowVirtualizer.scrollElement as HTMLElement | null

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || !grid.getCanFind()) return
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      if (event.key.toLowerCase() !== "f") return
      const element = gridElement()
      const target = event.target as Element | null
      // Nested Grids in Detail Rows have their own find.
      if (!element || target?.closest('[data-slot="data-grid"]') !== element) {
        return
      }
      // a Cell Editor leaves Ctrl/Cmd+F to the browser
      if (target?.closest('[data-slot="data-grid-cell-editor"]')) return
      event.preventDefault()
      focusInput.current = true
      if (grid.getIsFindOpen()) selectInput()
      else grid.openFind()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  })

  useLayoutEffect(() => {
    if (!state.open || !focusInput.current) return
    focusInput.current = false
    selectInput()
  })

  useEffect(() => {
    if (text === state.query) return
    const timer = setTimeout(() => grid.setFindQuery(text), debounceMs)
    return () => clearTimeout(timer)
  }, [text, state.query, grid, debounceMs])

  function selectInput() {
    inputRef.current?.focus()
    inputRef.current?.select()
  }

  if (!state.open) return null

  const step = (previous: boolean) => {
    grid.setFindQuery(text)
    const match = (previous ? grid.findPrevious() : grid.findNext()) as
      AnyMatch | undefined
    if (match) scrollToMatch(match)
  }

  const scrollToMatch = (match: AnyMatch) => {
    const { row, column } = match.cell
    const centerIndex = match.rowIndex - layout.topRows.length
    const rowIndex =
      layout.rows[centerIndex]?.id === row.id
        ? centerIndex
        : layout.rows.findIndex((item) => item?.id === row.id)
    const columnIndex = layout.columns.findIndex(
      (item) => item.id === column.id
    )
    if (rowIndex >= 0) layout.rowVirtualizer.scrollToIndex(rowIndex)
    if (columnIndex >= 0) layout.scrollToColumn(columnIndex)
  }

  const close = () => {
    grid.closeFind()
    // The grid moves focus on to its Focused Cell.
    gridElement()?.focus({ preventScroll: true })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault()
      step(event.shiftKey)
    } else if (event.key === "Escape") {
      event.preventDefault()
      close()
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault()
      selectInput()
    }
  }

  const gridText = grid.getText()
  const count = grid.getFindMatches().length
  const status = !state.query
    ? ""
    : count === 0
      ? gridText.findNoMatches
      : matchIndex >= 0
        ? gridText.findMatchPosition({ index: matchIndex + 1, count })
        : gridText.findMatchCount({ count })

  return (
    <div
      role="search"
      aria-label={gridText.find}
      data-slot="data-grid-find"
      className={cn("mb-2 flex items-center gap-1", className)}
      {...props}
    >
      <div className="relative w-full max-w-xs">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground rtl:right-2.5 rtl:left-auto"
        />
        <Input
          ref={inputRef}
          type="search"
          aria-label={gridText.findInGrid}
          placeholder={gridText.findPlaceholder}
          data-slot="data-grid-find-input"
          className="ps-8"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <span
        aria-live="polite"
        aria-atomic
        data-slot="data-grid-find-status"
        className="min-w-20 px-1 text-sm whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {status}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={gridText.findPrevious}
        disabled={!text}
        onClick={() => step(true)}
      >
        <ChevronUpIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={gridText.findNext}
        disabled={!text}
        onClick={() => step(false)}
      >
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={gridText.findClose}
        onClick={close}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
})
