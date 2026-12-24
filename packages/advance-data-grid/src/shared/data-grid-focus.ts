"use client"

import { createContext, useContext, useSyncExternalStore } from "react"

import type { FocusMove } from "@/headless/keyboard-navigation-feature"
import { ChangeEmitter } from "@/lib/change-emitter"

// A header to focus once rendered: the one over leaf column `index` in header row `level` (aria-rowindex).
export interface HeaderRequest {
  level: number
  index: number
}

// Which cell holds the tab stop, and whether the Grid should keep DOM focus on it.
export class GridFocus extends ChangeEmitter {
  tabStopCellId: string | undefined = undefined
  private active = false
  private holdingFocus = false
  private root: HTMLElement | null = null
  private header: HeaderRequest | undefined = undefined
  private navigator: (move: FocusMove) => void = () => {}
  private revealer: () => void = () => {}

  attach(root: HTMLElement | null) {
    this.root = root
  }

  // The Root moves the Focused Cell and scrolls it into view.
  setNavigator(navigator: (move: FocusMove) => void) {
    this.navigator = navigator
  }

  navigate(move: FocusMove) {
    this.navigator(move)
  }

  // The Root scrolls the Focused Cell into view.
  setRevealer(revealer: () => void) {
    this.revealer = revealer
  }

  reveal() {
    this.revealer()
  }

  isActive() {
    return this.active
  }

  setActive(active: boolean) {
    this.active = active
  }

  requestHeader(request: HeaderRequest) {
    this.header = request
  }

  takeHeader() {
    const header = this.header
    this.header = undefined
    return header
  }

  getIsHoldingFocus() {
    return this.holdingFocus
  }

  setTabStopCellId(cellId: string | undefined) {
    if (this.tabStopCellId === cellId) return
    this.tabStopCellId = cellId
    this.notify()
  }

  // Columns were selected from a header: the Focused Cell, now in one of them, takes the keys.
  focusCells(columnIds: string[]) {
    this.active = true
    this.holdFocus()
    // when the tab stop moves there, its cell takes focus by itself
    const tabStop = this.root?.querySelector<HTMLElement>(
      '[role="gridcell"][tabindex="0"]'
    )
    if (tabStop && columnIds.includes(tabStop.dataset.columnId ?? "")) {
      tabStop.focus({ preventScroll: true })
    }
  }

  // The focused cell is leaving the page: keep keyboard input in the Grid.
  holdFocus() {
    if (!this.root) return
    this.holdingFocus = true
    this.root.focus({ preventScroll: true })
    this.holdingFocus = false
  }
}

export const FocusContext = createContext<GridFocus | null>(null)

const detachedFocus = new GridFocus()

export function useIsTabStop(cellId: string) {
  const focus = useContext(FocusContext) ?? detachedFocus
  const isTabStop = useSyncExternalStore(
    focus.subscribe,
    () => focus.tabStopCellId === cellId,
    () => focus.tabStopCellId === cellId
  )
  return { focus, isTabStop }
}
