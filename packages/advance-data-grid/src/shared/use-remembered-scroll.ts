import type { RowData } from "@tanstack/react-table"
import { useLayoutEffect, useRef, type RefObject } from "react"

import { getGridRowModel } from "@/headless/grid-row-model"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { AnyDataGrid } from "@/shared/data-grid-context"

/** With `rememberState`: scrolls back to where the user was, and keeps track of where they are. */
export function useRememberedScroll(
  grid: AnyDataGrid,
  layout: DataGridVirtualizer<RowData>,
  scrollRef: RefObject<HTMLDivElement | null>
) {
  const layoutRef = useRef(layout)
  useLayoutEffect(() => {
    layoutRef.current = layout
  })
  const { rememberStateSoon, setScrollReader } = grid
  const enabled = Boolean(grid.options.rememberState)
  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!enabled || !element) return
    // on leaving, the element is gone before the state is stored
    let position = { top: element.scrollTop, left: element.scrollLeft }
    setScrollReader(() => {
      const { rows, rowVirtualizer, insets } = layoutRef.current
      const { top, left } = position
      const item =
        top > 0
          ? rowVirtualizer.getVirtualItemForOffset(top + insets.top)
          : undefined
      if (!item) return { left }
      const { index, start } = item
      const offset = top + insets.top - start
      return { left, row: { id: rows[index]?.id, index, offset } }
    })
    const onScroll = () => {
      position = { top: element.scrollTop, left: element.scrollLeft }
      rememberStateSoon()
    }
    element.addEventListener("scroll", onScroll, { passive: true })
    return () => element.removeEventListener("scroll", onScroll)
  }, [enabled, scrollRef, setScrollReader, rememberStateSoon])

  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element || layout.loading || !grid.getIsRestoringState()) return
    const { rows, rowVirtualizer, insets } = layout
    if (rows.length === 0) {
      // rows that are still on their way can be scrolled to later
      if (grid.getEmptyReason() === "no-matches") grid.finishRestoringState()
      return
    }
    if (!getGridRowModel(grid).getIsRowCountKnown() && !rows[0]) return
    const scroll = grid.getScrollToRestore()
    if (scroll) {
      const { row, left } = scroll
      if (row) {
        const found = rows.findIndex(
          (item) => item !== undefined && item.id === row.id
        )
        const index = Math.min(found < 0 ? row.index : found, rows.length - 1)
        const start = rowVirtualizer.measurementsCache[index]?.start ?? 0
        element.scrollTop = start - insets.top + row.offset
      }
      element.scrollLeft = left
    }
    grid.finishRestoringState()
  })
}
