"use client"

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type RefObject,
} from "react"
import { ChangeEmitter } from "@/lib/change-emitter"

export interface ColumnMenuState {
  columnId: string
  open: boolean
  /** Pointer x within the header (right-click); undefined anchors to the header's end. */
  offsetX: number | undefined
  /** Opened from the keyboard: the first item takes focus. */
  keyboard: boolean
}

export class ColumnMenuController extends ChangeEmitter {
  state: ColumnMenuState | null = null

  constructor(readonly gridRef: RefObject<HTMLElement | null>) {
    super()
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
    this.notify()
  }
}

export const ColumnMenuControllerContext =
  createContext<ColumnMenuController | null>(null)

export function useColumnMenuController(part: string) {
  const controller = useContext(ColumnMenuControllerContext)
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
