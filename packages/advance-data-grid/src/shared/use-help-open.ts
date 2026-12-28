"use client"

import { useState, useSyncExternalStore } from "react"

import { useGridContext } from "@/shared/data-grid-context"
import { sharedSubscribe } from "@/lib/shared-subscribe"

/** Whether Help is open, and how many times it has opened. */
export function useHelpOpen() {
  const grid = useGridContext("DataGridHelp")
  const open = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "helpOpen"),
    () => grid.getIsHelpOpen(),
    () => false
  )
  const [wasOpen, setWasOpen] = useState(open)
  const [opened, setOpened] = useState(open ? 1 : 0)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setOpened(opened + 1)
  }
  return { grid, open, opened }
}
