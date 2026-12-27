"use client"

import { getClientRect, type ClientRect } from "@dnd-kit/core"
import type { RowData } from "@tanstack/react-table"
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import type { GridColumn, GridRow } from "@/headless/features"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { getColumnDropUnit } from "@/headless/column-reordering-feature"
import type { AnyDataGrid } from "@/shared/data-grid-context"

export const motionDuration = 220
export const motionEasing = "cubic-bezier(0.2, 0, 0, 1)"

export interface Motion {
  enabled: boolean
  /** True when a layout change may animate now: enabled, mounted, not scrolling, no reduced motion. */
  isActive: () => boolean
  /** True shortly after the rows changed (filter, expand, drop), not after a sort, remeasure or scroll. */
  rowsJustChanged: () => boolean
}

export const MotionContext = createContext<Motion>({
  enabled: false,
  isActive: () => false,
  rowsJustChanged: () => false,
})

let reducedMotion: MediaQueryList | undefined
export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return true
  reducedMotion ??= window.matchMedia("(prefers-reduced-motion: reduce)")
  return reducedMotion.matches
}

export function useMotion(
  enabled: boolean,
  layout: DataGridVirtualizer<RowData>,
  grid: AnyDataGrid
): Motion {
  const ready = useRef(false)
  const rowsChangedAt = useRef(-Infinity)
  const sortPending = useRef(false)
  const sortKey = JSON.stringify(grid.atoms.sorting?.get() ?? [])
  // insertion effects run before the rows' layout effects in the same commit
  useInsertionEffect(() => {
    sortPending.current = true
  }, [sortKey])
  // sorted rows jump: moving every row at once is too much motion
  useInsertionEffect(() => {
    rowsChangedAt.current = sortPending.current ? -Infinity : performance.now()
    sortPending.current = false
  }, [layout.rows])
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      ready.current = true
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  const { rowVirtualizer, columnVirtualizer } = layout
  return useMemo(
    () => ({
      enabled,
      isActive: () =>
        enabled &&
        ready.current &&
        !rowVirtualizer.isScrolling &&
        !columnVirtualizer.isScrolling &&
        !prefersReducedMotion(),
      rowsJustChanged: () => performance.now() - rowsChangedAt.current < 400,
    }),
    [enabled, rowVirtualizer, columnVirtualizer]
  )
}

interface GlideState {
  animation?: Animation
  /** The offset the element was last told to rest at. */
  target: number
}

// Slides from `from` to `to` (px offsets from the element's laid-out position), picking up a running slide.
function glide(
  element: HTMLElement,
  state: GlideState,
  axis: "X" | "Y",
  from: number,
  to: number
) {
  let start = from
  if (state.animation?.playState === "running") {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
    start = from - state.target + (axis === "X" ? matrix.m41 : matrix.m42)
    state.animation.cancel()
  }
  state.target = to
  state.animation = undefined
  if (Math.abs(start - to) < 0.5) return
  state.animation = element.animate(
    [
      { transform: `translate${axis}(${start}px)` },
      { transform: `translate${axis}(${to}px)` },
    ],
    { duration: motionDuration, easing: motionEasing }
  )
}

export function fadeIn(element: HTMLElement) {
  element.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: motionDuration,
    easing: "ease-out",
  })
}

export interface RowDragShift {
  activeRowId: string | null
  activeIndex: number
  overIndex: number
}

/** How far a centre row moves while a row drag shows its would-be order. */
export function getRowDragShift(
  drag: RowDragShift,
  row: Pick<GridRow<RowData>, "id" | "getIsPinned"> | null,
  index: number,
  getRowsHeight: (index: number, count: number) => number
) {
  const { activeRowId, activeIndex: a, overIndex: o } = drag
  if (!row || activeRowId === null || a < 0 || o < 0 || a === o) return 0
  if (row.getIsPinned()) return 0
  if (row.id === activeRowId) {
    return o > a ? getRowsHeight(a + 1, o - a) : -getRowsHeight(o, a - o)
  }
  if (index > a && index <= o) return -getRowsHeight(a, 1)
  if (index >= o && index < a) return getRowsHeight(a, 1)
  return 0
}

/** Glides a positioned row when its top or drag shift changes; fades it in when it appears. */
export function useRowGlide(
  start: number,
  shift: number,
  enabled: boolean,
  /** Whether the row is held somewhere else than at `start`. */
  isHeld?: (element: HTMLElement) => boolean
) {
  const motion = useContext(MotionContext)
  const ref = useRef<HTMLElement | null>(null)
  const state = useRef<{ visual?: number; shift: number; glide: GlideState }>({
    shift,
    glide: { target: shift },
  })
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || !enabled) return
    const current = state.current
    const visual = start + shift
    const previous = current.visual
    const dragMoved = current.shift !== shift
    current.visual = visual
    current.shift = shift
    if (previous === undefined) {
      current.glide.target = shift
      if (motion.isActive() && motion.rowsJustChanged()) fadeIn(element)
      return
    }
    if (previous === visual) return
    if (
      !motion.isActive() ||
      !(dragMoved || motion.rowsJustChanged()) ||
      isHeld?.(element)
    ) {
      current.glide.animation?.cancel()
      current.glide.target = shift
      return
    }
    glide(element, current.glide, "Y", previous - start, shift)
  }, [start, shift, enabled, motion, isHeld])
  const setRef = useCallback((node: HTMLElement | null) => {
    ref.current = node
  }, [])
  return [
    setRef,
    enabled && shift ? `translateY(${shift}px)` : undefined,
  ] as const
}

export interface ColumnMotion {
  /** Resting offset of each moved column (leaf or group id), in inline-direction px. */
  offsets: ReadonlyMap<string, number>
  /** Where each column was, relative to its new resting place; null when this change doesn't animate. */
  from: ReadonlyMap<string, number> | null
  version: number
  /** -1 in right-to-left grids. */
  direction: 1 | -1
}

const noMotion: ColumnMotion = {
  offsets: new Map(),
  from: null,
  version: 0,
  direction: 1,
}

export const ColumnMotionContext = createContext<ColumnMotion>(noMotion)

/** Glides a header or body cell with its column. */
export function useColumnGlide(columnId: string) {
  const motion = useContext(ColumnMotionContext)
  const target = (motion.offsets.get(columnId) ?? 0) * motion.direction
  const ref = useRef<HTMLElement | null>(null)
  const state = useRef<GlideState>({ target })
  const version = useRef(motion.version)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || version.current === motion.version) return
    version.current = motion.version
    const from = motion.from?.get(columnId)
    if (from === undefined) {
      state.current.animation?.cancel()
      state.current.target = target
      return
    }
    glide(element, state.current, "X", from * motion.direction, target)
  }, [motion, columnId, target])
  const setRef = useCallback((node: HTMLElement | null) => {
    ref.current = node
  }, [])
  return [setRef, target ? `translateX(${target}px)` : undefined] as const
}

function leafIndexes(
  layout: DataGridVirtualizer<RowData>,
  column: GridColumn<RowData>,
  pinned: "start" | "end" | false
) {
  return column
    .getLeafColumns()
    .map((leaf) => layout.columns.indexOf(leaf))
    .filter(
      (index) => index >= 0 && layout.columns[index]?.getIsPinned() === pinned
    )
}

/** Offsets that show the order a column drag would drop into: the others step aside, the source takes the slot. */
export function getColumnDragShifts(
  layout: DataGridVirtualizer<RowData>,
  grid: AnyDataGrid,
  sourceId: string,
  overId: string | null,
  pinned: "start" | "end" | false
) {
  const shifts = new Map<string, number>()
  const source = grid.getColumn(sourceId)
  const target = overId ? grid.getColumn(overId) : undefined
  const unit = source && target ? getColumnDropUnit(source, target) : undefined
  if (!source || !unit || unit === source) return shifts
  const from = leafIndexes(layout, source, pinned)
  const to = leafIndexes(layout, unit, pinned)
  if (!from.length || !to.length) return shifts
  const a0 = Math.min(...from)
  const a1 = Math.max(...from)
  const o0 = Math.min(...to)
  const o1 = Math.max(...to)
  const width = (first: number, last: number) => {
    let total = 0
    for (let i = first; i <= last; i++) {
      total += layout.columns[i]?.getSize() ?? 0
    }
    return total
  }
  const shift = (first: number, last: number, by: number) => {
    for (let i = first; i <= last; i++) {
      const column = layout.columns[i]
      if (column) shifts.set(column.id, by)
    }
  }
  const moved = width(a0, a1)
  if (o0 > a1) {
    shift(a1 + 1, o1, -moved)
    shift(a0, a1, width(a1 + 1, o1))
  } else if (o1 < a0) {
    shift(o0, a0 - 1, moved)
    shift(a0, a1, -width(o0, a0 - 1))
  }
  // Column Groups whose leaves all move together move with them
  for (const [id] of [...shifts]) {
    let parent = grid.getColumn(id)?.parent
    while (parent && !shifts.has(parent.id)) {
      const offsets = new Set(
        leafIndexes(layout, parent, pinned).map((index) =>
          shifts.get(layout.columns[index]?.id ?? "")
        )
      )
      const [only] = offsets
      if (offsets.size !== 1 || only === undefined) break
      shifts.set(parent.id, only)
      parent = parent.parent
    }
  }
  return shifts
}

interface ColumnPlace {
  x: number
  /** Pinned columns are stored where they show in the view; others where they sit in the content. */
  pinned: boolean
}

interface ColumnSnapshot {
  key: string
  availableWidth: number
  places: Map<string, ColumnPlace>
  value: ColumnMotion
}

function columnPlaces(
  layout: DataGridVirtualizer<RowData>,
  shifts: ReadonlyMap<string, number>
) {
  const places = new Map<string, ColumnPlace>()
  const element = layout.columnVirtualizer.scrollElement
  const scrollLeft = Math.abs(element?.scrollLeft ?? 0)
  const viewport = element?.clientWidth ?? layout.totalWidth
  for (const column of layout.columns) {
    const pinned = column.getIsPinned()
    const base =
      pinned === "start"
        ? column.getStart("start")
        : pinned === "end"
          ? Math.min(
              layout.totalWidth -
                layout.endWidth +
                column.getStart("end") -
                scrollLeft,
              viewport - layout.endWidth + column.getStart("end")
            )
          : layout.startWidth + column.getStart("center")
    const place = { x: base + (shifts.get(column.id) ?? 0), pinned: !!pinned }
    places.set(column.id, place)
    for (let parent = column.parent; parent; parent = parent.parent) {
      if (!places.has(parent.id)) {
        places.set(parent.id, {
          x: base + (shifts.get(parent.id) ?? 0),
          pinned: !!pinned,
        })
      }
    }
  }
  return places
}

/** Tracks where every laid-out column rests and, when that changes, where it came from. */
export function useColumnMotion(
  layout: DataGridVirtualizer<RowData>,
  grid: AnyDataGrid,
  shifts: ReadonlyMap<string, number>,
  motion: Motion
): ColumnMotion {
  const direction = grid.getDirection() === "rtl" ? -1 : 1
  let key = `${direction}`
  for (const column of layout.columns) {
    key += `|${column.id}:${column.getIsPinned()}:${column.getSize()}`
  }
  for (const [id, offset] of shifts) key += `|${id}>${offset}`
  const [snapshot, setSnapshot] = useState<ColumnSnapshot | null>(null)
  if (snapshot?.key === key) return snapshot.value
  const places = columnPlaces(layout, shifts)
  let from: Map<string, number> | null = null
  const resizing = grid.atoms.columnResizing.get().isResizingColumn !== false
  // a wider or narrower Grid resizes its columns; that isn't a move
  const availableWidth = grid.getAvailableWidth()
  const sameWidth = snapshot?.availableWidth === availableWidth
  if (snapshot && sameWidth && !resizing && motion.isActive()) {
    const scrollLeft = Math.abs(
      layout.columnVirtualizer.scrollElement?.scrollLeft ?? 0
    )
    const inView = (place: ColumnPlace) =>
      place.pinned ? place.x : place.x - scrollLeft
    from = new Map()
    for (const [id, place] of places) {
      const before = snapshot.places.get(id)
      if (!before) continue
      const offset = shifts.get(id) ?? 0
      from.set(id, inView(before) - (inView(place) - offset))
    }
  }
  const next: ColumnSnapshot = {
    key,
    availableWidth,
    places,
    value: {
      offsets: shifts,
      from,
      version: (snapshot?.value.version ?? 0) + 1,
      direction,
    },
  }
  setSnapshot(next)
  return next.value
}

// Droppables measured where they rest, so rows stepping aside don't move the drop targets.
export function measureDroppable(element: HTMLElement): ClientRect {
  const rect = getClientRect(element, { ignoreTransform: true })
  let x = 0
  let y = 0
  for (
    let node = element.parentElement;
    node && node.dataset.slot !== "data-grid";
    node = node.parentElement
  ) {
    const slot = node.dataset.slot
    if (slot !== "data-grid-row" && slot !== "data-grid-row-group") continue
    const transform = getComputedStyle(node).transform
    if (!transform || transform === "none") continue
    const matrix = new DOMMatrixReadOnly(transform)
    x += matrix.m41
    y += matrix.m42
  }
  if (!x && !y) return rect
  return {
    ...rect,
    top: rect.top - y,
    bottom: rect.bottom - y,
    left: rect.left - x,
    right: rect.right - x,
  }
}
