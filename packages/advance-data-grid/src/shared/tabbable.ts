const controls =
  ":is(a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]):not([disabled], [aria-hidden=true], [inert] *)"

export const focusGuardSlot = "data-grid-focus-guard"

// Tab stops at one radio button of a group: the checked one, if any
const isSkippedRadio = (element: HTMLElement) => {
  if (!(element instanceof HTMLInputElement) || element.type !== "radio") {
    return false
  }
  if (element.checked || !element.name) return false
  const scope = element.form ?? element.ownerDocument
  return [
    ...scope.querySelectorAll<HTMLInputElement>("input[type=radio]:checked"),
  ].some((radio) => radio.name === element.name && radio.form === element.form)
}

/** What Tab stops at inside `root`, in order. */
export const getTabbables = (root: Element) =>
  [...root.querySelectorAll<HTMLElement>(controls)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !isSkippedRadio(element) &&
      element.dataset.slot !== focusGuardSlot &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden"
  )

export const isAfter = (element: Element, from: Element) =>
  !!(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)

/** Focuses the other end when Tab would leave `root` from `from`; false when it wouldn't. */
export function wrapTab(root: Element, from: Element, back: boolean) {
  // Tab goes past the open Detail Rows of a Grid in here
  const stops = getTabbables(root).filter((stop) => {
    const detail = stop.closest("[data-detail-of]")
    return !detail || detail.contains(root) || detail.contains(from)
  })
  const goesOn = stops.some((stop) =>
    back
      ? stop !== from && !stop.contains(from) && isAfter(from, stop)
      : isAfter(stop, from)
  )
  if (goesOn) return false
  ;(back ? stops.at(-1) : stops[0])?.focus()
  return true
}
