"use client"

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react"

import { useGridContext, type AnyDataGrid } from "@/shared/data-grid-context"
import { sharedSubscribe } from "@/lib/shared-subscribe"

export interface HelpDialogProps {
  grid: AnyDataGrid
  open: boolean
  /** How many times Help has opened. */
  opened: number
}

type HelpDialog = ComponentType<HelpDialogProps>

/** The Help popup, loaded when Help first opens. If that fails, Help closes and the next try loads it again. */
export function useHelpDialog(load: () => Promise<{ default: HelpDialog }>) {
  const { grid, open, opened } = useHelpOpen()
  const [Dialog, setDialog] = useState<HelpDialog>()
  const wanted = open && !Dialog
  useEffect(() => {
    if (!wanted) return
    let current = true
    load().then(
      (loaded) => {
        if (current) setDialog(() => loaded.default)
      },
      (error: unknown) => {
        if (!current) return
        console.error("Help could not be loaded.", error)
        grid.closeHelp()
      }
    )
    return () => {
      current = false
    }
    // `grid` is a new object on each render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, load])
  return { Dialog, props: { grid, open, opened } }
}

function useHelpOpen() {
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
