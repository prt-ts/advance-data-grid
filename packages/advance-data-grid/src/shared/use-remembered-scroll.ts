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

  // where the restore scrolled to while it waits for the rows there
  const waitingAt = useRef<number>(undefined)
  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element || layout.loading || !grid.getIsRestoringState()) return
    const finish = () => {
      waitingAt.current = undefined
      grid.finishRestoringState()
    }
    const { rows, rowVirtualizer, insets } = layout
    const rowModel = getGridRowModel(grid)
    if (rows.length === 0) {
      // rows the app is still fetching can be scrolled to later
      const reason = grid.getEmptyReason()
      if (reason === "no-matches" || (reason && grid.options.dataSource)) {
        finish()
      }
      return
    }
    const countKnown = rowModel.getIsRowCountKnown()
    if (!countKnown && !rows[0]) return
    const scroll = grid.getScrollToRestore()
    if (!scroll?.row) {
      if (scroll) element.scrollLeft = scroll.left
      finish()
      return
    }
    const { row, left } = scroll
    if (
      waitingAt.current !== undefined &&
      Math.abs(element.scrollTop - waitingAt.current) > 1
    ) {
      // the user scrolled on
      finish()
      return
    }
    const found = rows.findIndex(
      (item) => item !== undefined && item.id === row.id
    )
    if (found < 0 && row.id !== undefined) {
      const page = rowModel.getPage()?.pageIndex
      grid.showRowPage(row.id)
      // new rows moved it to another page: go on when that one is drawn
      if (rowModel.getPage()?.pageIndex !== page) return
    }
    const index = found < 0 ? Math.min(row.index, rows.length - 1) : found
    const start = rowVirtualizer.measurementsCache[index]?.start ?? 0
    element.scrollTop = start - insets.top + row.offset
    element.scrollLeft = left
    const state = rowModel.getRowState(index)
    const settled = state === "loaded" || state === "failed"
    if (found >= 0 || (settled && (countKnown || index === row.index))) {
      finish()
    } else waitingAt.current = element.scrollTop
  })
}
