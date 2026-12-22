import type { RowData } from "@tanstack/react-table"
import { useEffect, useRef, type RefObject } from "react"

import type { GridCell } from "@/headless/features"

const fallbackFlashColor = "rgba(250, 204, 21, 0.35)"

const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

/** Flashes the element's background when the cell's value changes; holds without fading under reduced motion. */
export function useCellFlash<TData extends RowData>(
  cell: GridCell<TData>,
  ref: RefObject<HTMLElement | null>
) {
  const value = cell.getValue()
  const canFlash = cell.column.getCanFlash()
  const duration = cell.column.getFlashDuration()
  const previous = useRef(value)

  useEffect(() => {
    const changed = !sameValue(previous.current, value)
    previous.current = value
    const element = ref.current
    if (!changed || !canFlash || !element?.animate) return
    const color =
      getComputedStyle(element)
        .getPropertyValue("--data-grid-cell-flash")
        .trim() || fallbackFlashColor
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches
    element.animate(
      reduceMotion
        ? [{ backgroundColor: color }, { backgroundColor: color }]
        : [{ backgroundColor: color }],
      { duration, easing: "ease-out" }
    )
  }, [value, canFlash, duration, ref])
}
