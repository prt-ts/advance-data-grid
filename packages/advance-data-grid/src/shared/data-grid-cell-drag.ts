export interface DraggedCell {
  rowId: string
  columnId: string
}

export interface CellDragOptions {
  /** Widths and heights the header and pinned cells cover at each edge. */
  getInsets: () => { top: number; bottom: number; start: number; end: number }
  /** Height of the groups held at the top, under the top inset. */
  getStuckHeight: () => number
  rtl: boolean
  /** The cell under the pointer; `scrolled` when the Grid scrolled it there. */
  onCell: (cell: DraggedCell, scrolled: boolean) => void
  onEnd: () => void
}

function cellUnder(root: Element, x: number, y: number) {
  const target = document.elementFromPoint(x, y)?.closest('[role="gridcell"]')
  if (!target || target.closest('[data-slot="data-grid"]') !== root) return
  const rowId = target.getAttribute("data-row-id")
  const columnId = target.getAttribute("data-column-id")
  return rowId === null || columnId === null ? undefined : { rowId, columnId }
}

const speed = (distance: number) => Math.min(40, Math.ceil(distance / 2) + 4)

// pixels to scroll per frame for a pointer outside `from`..`to`
const scrollStep = (at: number, from: number, to: number) =>
  at < from ? -speed(from - at) : at > to ? speed(at - to) : 0

const clampInside = (at: number, from: number, to: number) =>
  Math.min(Math.max(at, from + 1), to - 1)

/** The group's row around `element` while it is held at the top, away from its own place. */
export function getHeldGroup(element: Element | null) {
  const row = element?.closest<HTMLElement>(
    '[data-slot="data-grid-group-area"] > [data-slot="data-grid-row-group"]'
  )
  return row && row.offsetTop > 0 ? row : undefined
}

/** Follows a pressed pointer over the Grid's cells and scrolls while it is held past an edge; returns a cancel. */
export function trackCellDrag(
  root: HTMLElement,
  { getInsets, getStuckHeight: getStuck, rtl, onCell, onEnd }: CellDragOptions
) {
  // a drag that starts on a held group goes along its cells
  const startsHeld = getHeldGroup(document.activeElement) !== undefined
  const getStuckHeight = () => (startsHeld ? 0 : getStuck())
  let pointer: { x: number; y: number } | undefined
  let frame = 0
  let stopped = false

  const report = (x: number, y: number, scrolled: boolean) => {
    const cell = stopped ? undefined : cellUnder(root, x, y)
    if (cell) onCell(cell, scrolled)
  }

  // its cells belong to rows far above the ones next to them
  const isOverStuckGroup = (y: number) => {
    const stuck = getStuckHeight()
    const top =
      root.getBoundingClientRect().top + root.clientTop + getInsets().top
    return stuck > 0 && y >= top && y < top + stuck
  }

  const tick = () => {
    frame = 0
    if (!pointer) return
    const rect = root.getBoundingClientRect()
    const insets = getInsets()
    const x = rect.left + root.clientLeft
    const y = rect.top + root.clientTop
    const left = x + (rtl ? insets.end : insets.start)
    const right = x + root.clientWidth - (rtl ? insets.start : insets.end)
    const top = y + insets.top + getStuckHeight()
    const bottom = y + root.clientHeight - insets.bottom
    const dx = scrollStep(pointer.x, left, right)
    const dy = scrollStep(pointer.y, top, bottom)
    if (!dx && !dy) return
    root.scrollBy({ left: dx, top: dy })
    const edgeX = clampInside(pointer.x, left, right)
    const edgeY = clampInside(pointer.y, top, bottom)
    // after the scroll's re-render, so the cell at the edge is the new one
    requestAnimationFrame(() => report(edgeX, edgeY, true))
    frame = requestAnimationFrame(tick)
  }

  const onMove = (event: MouseEvent) => {
    pointer = { x: event.clientX, y: event.clientY }
    if (!isOverStuckGroup(pointer.y)) report(pointer.x, pointer.y, false)
    if (!frame) frame = requestAnimationFrame(tick)
  }
  const stop = () => {
    stopped = true
    cancelAnimationFrame(frame)
    document.removeEventListener("mousemove", onMove)
    document.removeEventListener("mouseup", onUp)
  }
  const onUp = () => {
    stop()
    onEnd()
  }
  document.addEventListener("mousemove", onMove)
  document.addEventListener("mouseup", onUp)
  return stop
}
