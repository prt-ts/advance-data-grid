import { useSyncExternalStore } from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"
import { sharedSubscribe } from "@/lib/shared-subscribe"

/** Where someone is in Help, so it goes on from there when it moves. */
export interface HelpReading {
  topic?: string
  query: string
}

interface HelpDock {
  /** Side panels that can show Help. */
  panels: number
  /** Open Help is in the side panel instead of the popup. */
  docked: boolean
  reading?: HelpReading
}

// The popup and the side panel are apart in the page, and either may be missing.
function createDockStore() {
  let dock: HelpDock = { panels: 0, docked: false }
  const listeners = new Set<() => void>()
  const enters = new Set<() => void>()
  const set = (next: Partial<HelpDock>) => {
    dock = { ...dock, ...next }
    listeners.forEach((listener) => listener())
  }
  return {
    get: () => dock,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    /** `enter` puts focus in the Help of this side panel. */
    addPanel: (enter: () => void) => {
      enters.add(enter)
      set({ panels: enters.size })
      return () => {
        enters.delete(enter)
        set({ panels: enters.size })
      }
    },
    move: (docked: boolean, reading?: HelpReading) => set({ docked, reading }),
    reset: () => {
      if (dock.docked || dock.reading)
        set({ docked: false, reading: undefined })
    },
    enter: () => [...enters][0]?.(),
  }
}

const stores = new WeakMap<object, ReturnType<typeof createDockStore>>()

export function getHelpDock(grid: AnyDataGrid) {
  let store = stores.get(grid.atoms)
  if (!store) stores.set(grid.atoms, (store = createDockStore()))
  return store
}

/** Whether Help is open, and where. */
export function useHelpPlace(grid: AnyDataGrid) {
  const store = getHelpDock(grid)
  const { panels, docked, reading } = useSyncExternalStore(
    store.subscribe,
    store.get,
    store.get
  )
  const open = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "helpOpen"),
    () => grid.getIsHelpOpen(),
    () => false
  )
  return { store, open, docked, canDock: panels > 0, reading }
}

/** Opens Help, or goes into it when it is already open in the side panel. */
export function openOrEnterHelp(grid: AnyDataGrid) {
  const store = getHelpDock(grid)
  if (grid.getIsHelpOpen() && store.get().docked) store.enter()
  else grid.openHelp()
}
