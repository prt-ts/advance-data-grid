"use client"

import { createContext, use, useSyncExternalStore, type RefObject } from "react"

export interface ColumnMenuState {
  columnId: string
  open: boolean
  /** Pointer x within the header (right-click); undefined anchors to the header's end. */
  offsetX: number | undefined
  /** Opened from the keyboard: the first item takes focus. */
  keyboard: boolean
}

export class ColumnMenuController {
  state: ColumnMenuState | null = null
  private listeners = new Set<() => void>()

  constructor(readonly gridRef: RefObject<HTMLElement | null>) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = () => this.state

  open(
    columnId: string,
    { offsetX, keyboard = false }: { offsetX?: number; keyboard?: boolean } = {}
  ) {
    this.set({ columnId, open: true, offsetX, keyboard })
  }

  close() {
    if (this.state?.open) this.set({ ...this.state, open: false })
  }

  isOpenFor(columnId: string) {
    return this.state?.open === true && this.state.columnId === columnId
  }

  findHeader(columnId: string) {
    return (
      this.gridRef.current?.querySelector<HTMLElement>(
        `[data-slot="data-grid-header-cell"][data-column-id="${CSS.escape(columnId)}"]`
      ) ?? null
    )
  }

  private set(state: ColumnMenuState) {
    this.state = state
    for (const listener of this.listeners) listener()
  }
}

export const ColumnMenuControllerContext =
  createContext<ColumnMenuController | null>(null)

export function useColumnMenuController(part: string) {
  const controller = use(ColumnMenuControllerContext)
  if (!controller) {
    throw new Error(`${part} must be rendered inside <DataGridRoot>.`)
  }
  return controller
}

export function useColumnMenuOpen(
  controller: ColumnMenuController,
  columnId: string
) {
  return useSyncExternalStore(
    controller.subscribe,
    () => controller.isOpenFor(columnId),
    () => false
  )
}
