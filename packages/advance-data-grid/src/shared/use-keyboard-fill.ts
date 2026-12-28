"use client"

import { useEffect, useLayoutEffect, useState } from "react"

import type { FillMove } from "@/headless/fill-handle-feature"
import type { AnyDataGrid } from "@/shared/data-grid-context"

type Reveal = (rowId: string, columnId: string) => void

/** A fill made with Alt+Shift+arrows: the keys grow its preview, and letting go of Alt or Shift fills. */
class KeyboardFill {
  private active = false

  constructor(
    private grid: AnyDataGrid,
    private reveal: Reveal
  ) {}

  update(grid: AnyDataGrid, reveal: Reveal) {
    // `grid` is a new object on each render; its atoms stay
    if (grid.atoms !== this.grid.atoms) this.cancel()
    this.grid = grid
    this.reveal = reveal
  }

  move = (move: FillMove) => {
    if (!this.active) {
      this.active = true
      document.addEventListener("keyup", this.onKeyUp, true)
      document.addEventListener("keydown", this.onKeyDown, true)
      document.addEventListener("mousedown", this.cancel, true)
      window.addEventListener("blur", this.cancel)
    }
    const reached = this.grid.moveFillPreview(move)
    if (reached) this.reveal(reached.rowId, reached.columnId)
  }

  cancel = () => {
    if (this.stop()) this.grid.setFillPreview(null)
  }

  private stop() {
    if (!this.active) return false
    this.active = false
    document.removeEventListener("keyup", this.onKeyUp, true)
    document.removeEventListener("keydown", this.onKeyDown, true)
    document.removeEventListener("mousedown", this.cancel, true)
    window.removeEventListener("blur", this.cancel)
    return true
  }

  private onKeyUp = (event: KeyboardEvent) => {
    if (event.key !== "Alt" && event.key !== "Shift") return
    // keeps Alt from opening the browser's menu
    event.preventDefault()
    // the other Alt or Shift key is still down
    if (event.altKey && event.shiftKey) return
    if (this.stop()) this.grid.commitFillPreview()
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return
    event.preventDefault()
    event.stopPropagation()
    this.cancel()
  }
}

export function useKeyboardFill(grid: AnyDataGrid, reveal: Reveal) {
  const [fill] = useState(() => new KeyboardFill(grid, reveal))
  useLayoutEffect(() => fill.update(grid, reveal))
  useEffect(() => fill.cancel, [fill])
  return fill.move
}
