import { useLayoutEffect, useRef, type RefObject } from "react"

const always = () => true

/** Gives focus back to what had it when the popup opened, unless the user moved it elsewhere. */
export function useFocusReturn(
  open: boolean,
  popupRef: RefObject<HTMLElement | null>,
  /** Read as the popup closes; false leaves focus alone. */
  returns: () => boolean = always
) {
  const opener = useRef<Element | null>(null)
  useLayoutEffect(() => {
    const { activeElement, body } = document
    if (open) {
      // the first one: StrictMode runs this again with focus in the popup
      opener.current ??= activeElement
      return
    }
    const element = opener.current
    opener.current = null
    // not in a cleanup: React would put focus back on the item the user chose
    if (!element || !returns()) return
    const lost =
      !activeElement ||
      activeElement === body ||
      popupRef.current?.contains(activeElement) === true ||
      // a submenu is a popup of its own
      activeElement.closest('[role="menu"]') !== null
    if (lost && element instanceof HTMLElement && element.isConnected) {
      element.focus({ preventScroll: true })
    }
  }, [open, popupRef, returns])
}
