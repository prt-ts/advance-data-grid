"use client"

import { createContext, use, useSyncExternalStore } from "react"

import type { FocusMove } from "@/headless/keyboard-navigation-feature"

// A header to focus once rendered: the one over leaf column `index` in header row `level` (aria-rowindex).
export interface HeaderRequest {
  level: number
  index: number
}

// Which cell holds the tab stop, and whether the Grid should keep DOM focus on it.
export class GridFocus {
  tabStop: string | undefined = undefined
  private active = false
  private parking = false
  private root: HTMLElement | null = null
  private header: HeaderRequest | undefined = undefined
  private listeners = new Set<() => void>()
  private navigator: (move: FocusMove) => void = () => {}
  private revealer: () => void = () => {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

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

  isParking() {
    return this.parking
  }

  setTabStop(cellId: string | undefined) {
    if (this.tabStop === cellId) return
    this.tabStop = cellId
    for (const listener of this.listeners) listener()
  }

  // The focused cell is leaving the page: keep keyboard input in the Grid.
  park() {
    if (!this.root) return
    this.parking = true
    this.root.focus({ preventScroll: true })
    this.parking = false
  }
}

export const FocusContext = createContext<GridFocus | null>(null)

const detachedFocus = new GridFocus()

export function useIsTabStop(cellId: string) {
  const focus = use(FocusContext) ?? detachedFocus
  const isTabStop = useSyncExternalStore(
    focus.subscribe,
    () => focus.tabStop === cellId,
    () => focus.tabStop === cellId
  )
  return { focus, isTabStop }
}
