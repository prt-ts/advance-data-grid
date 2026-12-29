"use client"

import { useEffect, useState, type ComponentType } from "react"

import { useGridContext, type AnyDataGrid } from "@/shared/data-grid-context"
import { useHelpPlace, type HelpReading } from "@/shared/help/help-dock"

export interface HelpDialogProps {
  grid: AnyDataGrid
  open: boolean
  /** How many times the popup has opened. */
  opened: number
  /** Where to start; the first topic when omitted. */
  reading?: HelpReading
  /** Moves Help to the side panel; undefined when there is none. */
  onDock?: (reading: HelpReading) => void
}

export interface HelpPanelProps {
  grid: AnyDataGrid
  reading?: HelpReading
  /** Moves Help to the popup. */
  onUndock: (reading: HelpReading) => void
  onClose: () => void
}

type Loader<TProps> = () => Promise<{ default: ComponentType<TProps> }>

// Loaded when first wanted. If that fails, Help closes and the next try loads it again.
function useLoaded<TProps>(
  grid: AnyDataGrid,
  wanted: boolean,
  load: Loader<TProps>
) {
  const [Loaded, setLoaded] = useState<ComponentType<TProps>>()
  const missing = wanted && !Loaded
  useEffect(() => {
    if (!missing) return
    let current = true
    load().then(
      (loaded) => {
        if (current) setLoaded(() => loaded.default)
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
  }, [missing, load])
  return Loaded
}

/** The Help popup, loaded when Help first opens. */
export function useHelpDialog(load: Loader<HelpDialogProps>) {
  const grid = useGridContext("DataGridHelp")
  const { store, open: helpOpen, docked, canDock, reading } = useHelpPlace(grid)
  const open = helpOpen && !docked
  const [wasOpen, setWasOpen] = useState(open)
  const [opened, setOpened] = useState(open ? 1 : 0)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setOpened(opened + 1)
  }
  // the next opening is a popup again, from the start
  useEffect(() => {
    if (!helpOpen) store.reset()
  }, [helpOpen, store])
  // the side panel was taken away
  const homeless = helpOpen && docked && !canDock
  useEffect(() => {
    if (homeless) grid.closeHelp()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeless])
  const props: HelpDialogProps = {
    grid,
    open,
    opened,
    reading,
    onDock: canDock ? (from) => store.move(true, from) : undefined,
  }
  return { Dialog: useLoaded(grid, open, load), props }
}

/** Help inside the side panel, loaded like the popup. */
export function useHelpPanel(grid: AnyDataGrid, load: Loader<HelpPanelProps>) {
  return { Panel: useLoaded(grid, true, load) }
}
