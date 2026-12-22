import { createContext, type Context } from "react"

import type { DataGridState } from "@/headless/features"

/** Keeps the state of Grids inside one Detail Row while the row is closed or scrolled away. */
export interface DetailRowStateStore {
  /** A slot for the next Grid that mounts in the Detail Row, in mount order. */
  claim: () => number
  get: (slot: number) => DataGridState | undefined
  set: (slot: number, state: DataGridState) => void
}

let context: Context<DetailRowStateStore | null> | undefined

// created on first use so the headless entry stays importable from server code
export function getDetailRowStateContext() {
  return (context ??= createContext<DetailRowStateStore | null>(null))
}

const statesByGrid = new WeakMap<object, Map<string, DataGridState>>()

export function createDetailRowStateStore(
  grid: object,
  rowId: string
): DetailRowStateStore {
  let states = statesByGrid.get(grid)
  if (!states) statesByGrid.set(grid, (states = new Map()))
  const saved = states
  let next = 0
  const key = (slot: number) => `${rowId}\u0000${slot}`
  return {
    claim: () => next++,
    get: (slot) => saved.get(key(slot)),
    set: (slot, state) => void saved.set(key(slot), state),
  }
}
