import { createContext, type RefObject } from "react"

import { ChangeEmitter } from "@/lib/change-emitter"

export interface CellMenuState {
  rowId: string
  columnId: string
  open: boolean
  /** Pointer position within the cell (right-click); undefined anchors below the cell. */
  offset: { x: number; y: number } | undefined
  keyboard: boolean
}

export class CellMenuController extends ChangeEmitter {
  state: CellMenuState | null = null
  private menus = 0

  constructor(readonly gridRef: RefObject<HTMLElement | null>) {
    super()
  }

  getSnapshot = () => this.state

  /** A rendered `DataGridCellMenu` registers itself; without one the browser's menu stays. */
  register() {
    this.menus++
    return () => {
      this.menus--
    }
  }

  hasMenu() {
    return this.menus > 0
  }

  open(
    rowId: string,
    columnId: string,
    {
      offset,
      keyboard = false,
    }: { offset?: { x: number; y: number }; keyboard?: boolean } = {}
  ) {
    this.set({ rowId, columnId, open: true, offset, keyboard })
  }

  close() {
    if (this.state?.open) this.set({ ...this.state, open: false })
  }

  isOpenFor(rowId: string, columnId: string) {
    return (
      this.state?.open === true &&
      this.state.rowId === rowId &&
      this.state.columnId === columnId
    )
  }

  findCell(rowId: string, columnId: string) {
    return (
      this.gridRef.current?.querySelector<HTMLElement>(
        `[data-slot="data-grid-cell"][data-row-id="${CSS.escape(rowId)}"][data-column-id="${CSS.escape(columnId)}"]`
      ) ?? null
    )
  }

  private set(state: CellMenuState) {
    this.state = state
    this.notify()
  }
}

export const CellMenuControllerContext =
  createContext<CellMenuController | null>(null)
