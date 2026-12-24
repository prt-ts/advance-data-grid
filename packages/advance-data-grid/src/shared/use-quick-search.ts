"use client"

import { useEffect, useState } from "react"

import { getQuickSearch } from "@/headless/quick-search-feature"
import { useGridProp } from "@/shared/use-grid-prop"

/** The search box's text; rows are filtered `debounceMs` after typing stops. */
export function useQuickSearch(gridProp: unknown, debounceMs: number) {
  const grid = useGridProp(gridProp, "DataGridQuickSearch")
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

  const gridText = grid.getText()
  return {
    value: text,
    setText,
    label: gridText.quickSearch,
    placeholder: gridText.quickSearchPlaceholder,
  }
}
