import type { RowData } from "@tanstack/react-table"
import { useCallback, useRef, useSyncExternalStore } from "react"

import type { GridRow } from "@/headless/features"
import { sharedSubscribe } from "@/lib/shared-subscribe"

/** The height a row measured from its content had before it was edited; it keeps that much while its cells show one line. */
export function useEditingHeight<TData extends RowData>(
  row: GridRow<TData>,
  autoHeight: boolean
) {
  const { atoms } = row.table
  const element = useRef<HTMLElement | null>(null)
  const held = useRef<number | undefined>(undefined)
  const setElement = useCallback((node: HTMLElement | null) => {
    element.current = node
  }, [])
  // runs as the edit starts, before the row is drawn again
  const getHeight = () => {
    const editing =
      atoms.editingCell.get()?.rowId === row.id ||
      atoms.editingRow.get()?.rowId === row.id
    if (!autoHeight || !editing) held.current = undefined
    else if (held.current === undefined && element.current) {
      const height = parseFloat(getComputedStyle(element.current).height)
      if (height > 0) held.current = height
    }
    return held.current
  }
  const subscribe = sharedSubscribe(atoms, "editingCell", "editingRow")
  const height = useSyncExternalStore(subscribe, getHeight, () => undefined)
  return [height, setElement] as const
}
