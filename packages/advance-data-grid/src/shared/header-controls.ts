const controls =
  ":is(a[href], button, input, select, textarea, [tabindex]):not([disabled], [aria-hidden=true], [data-slot=data-grid-column-resize-handle])"

/** The controls Enter gives access to in a header, in the order they are drawn. */
export const getHeaderControls = (header: Element) =>
  [...header.querySelectorAll<HTMLElement>(controls)].filter(
    (control) => control.getClientRects().length > 0
  )

/** Moves focus to the next control of the header, from the last one to the first. */
export function moveInHeader(header: Element, back: boolean) {
  const stops = getHeaderControls(header)
  const index = stops.indexOf(document.activeElement as HTMLElement)
  const next = back
    ? stops.at(index > 0 ? index - 1 : -1)
    : stops[(index + 1) % stops.length]
  next?.focus({ preventScroll: true })
}
