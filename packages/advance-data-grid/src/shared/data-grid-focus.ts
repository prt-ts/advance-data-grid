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
  /** The header whose controls the user went into with Enter: Tab stays among them. */
  private enteredHeader: Element | null = null
  // row navigation: the row the user went into, to move between its cells
  private enteredRowId: string | undefined = undefined
  // the Focused Cell, when its popup editor has just closed
  private popupClosedCellId: string | null = null
  private readonly editors = new Set<() => void>()
  private readonly insidePresses = new WeakSet<Event>()
  private active = false
  private holdingFocus = false
  private root: HTMLElement | null = null
  private header: HeaderRequest | undefined = undefined
  private detailRowId: string | undefined = undefined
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

  setPopupClosed(cellId: string | null) {
    this.popupClosedCellId = cellId
  }

  isPopupClosed(cellId: string | undefined) {
    return cellId !== undefined && this.popupClosedCellId === cellId
  }

  // Row Editing Mode: an open editor writes its value to the Draft when asked.
  addEditor(commit: () => void) {
    this.editors.add(commit)
    return () => {
      this.editors.delete(commit)
    }
  }

  commitEditors() {
    for (const commit of [...this.editors]) commit()
  }

  // A press in an editor or its popup, wherever that is on the page.
  markInside(event: Event) {
    this.insidePresses.add(event)
  }

  isInside(event: Event) {
    return this.insidePresses.has(event)
  }

  setEnteredHeader(header: Element | null) {
    this.enteredHeader = header
  }

  isInHeader(header: Element) {
    return this.enteredHeader === header
  }

  setEnteredRow(rowId: string | undefined) {
    if (this.enteredRowId === rowId) return
    this.enteredRowId = rowId
    this.notify()
  }

  isInRow(rowId: string | undefined) {
    return rowId !== undefined && this.enteredRowId === rowId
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

  /** The row whose Detail Row takes focus once it is drawn. */
  getDetailRequest() {
    return this.detailRowId
  }

  requestDetail(rowId: string | undefined) {
    this.detailRowId = rowId
  }

  getIsHoldingFocus() {
    return this.holdingFocus
  }

  setTabStopCellId(cellId: string | undefined) {
    if (this.tabStopCellId === cellId) return
    this.popupClosedCellId = null
    this.tabStopCellId = cellId
    this.notify()
  }

  // Columns were selected from a header: the Focused Cell, now in one of them, takes the keys.
  focusCells(columnIds: string[]) {
    this.active = true
    this.holdFocus()
    // when the tab stop moves there, its cell takes focus by itself
    const tabStop = this.root?.querySelector<HTMLElement>(
      '[role="gridcell"][data-tab-stop]'
    )
    if (tabStop && columnIds.includes(tabStop.dataset.columnId ?? "")) {
      tabStop.focus({ preventScroll: true })
    }
  }

  // Goes on to a cell or header by itself.
  focusRoot() {
    this.root?.focus({ preventScroll: true })
  }

  // The focused cell is leaving the page: keep keyboard input in the Grid.
  holdFocus(on = this.root) {
    if (!on) return
    this.holdingFocus = true
    on.focus({ preventScroll: true })
    this.holdingFocus = false
  }
}

/** Where focus goes when a header's popup closes: back to its button inside an entered header, else to the header. */
export const getHeaderReturn = (
  focus: GridFocus | null,
  trigger: HTMLElement | null
) => {
  const header = trigger?.closest<HTMLElement>('[role="columnheader"]')
  return header && focus?.isInHeader(header) ? trigger : header
}

export const FocusContext = createContext<GridFocus | null>(null)

const detachedFocus = new GridFocus()

/** Row navigation: whether the user went into the row, to its cells. */
export function useIsInRow(rowId: string) {
  const focus = useContext(FocusContext) ?? detachedFocus
  const isInRow = () => focus.isInRow(rowId)
  return useSyncExternalStore(focus.subscribe, isInRow, isInRow)
}

export function useIsTabStop(cellId: string) {
  const focus = useContext(FocusContext) ?? detachedFocus
  const isTabStop = useSyncExternalStore(
    focus.subscribe,
    () => focus.tabStopCellId === cellId,
    () => focus.tabStopCellId === cellId
  )
  return { focus, isTabStop }
}
