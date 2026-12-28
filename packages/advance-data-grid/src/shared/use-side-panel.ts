"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import { ResizableAsideContext } from "@/shared/data-grid-context"
import { getTabbables, wrapTab } from "@/shared/tabbable"
import { useGridProp } from "@/shared/use-grid-prop"

export interface DataGridSidePanelContext<TData extends RowData = RowData> {
  grid: DataGridInstance<TData, unknown>
  close: () => void
}

export interface DataGridSidePanelDefinition<TData extends RowData = RowData> {
  id: string
  label: string
  icon?: ReactNode
  content: ReactNode | ((context: DataGridSidePanelContext<TData>) => ReactNode)
}

/** The built-in panels by name ("pivot" and "properties" are not in the defaults), or a custom panel. */
export type DataGridSidePanelItem<TData extends RowData = RowData> =
  | "columns"
  | "filters"
  | "pivot"
  | "views"
  | "properties"
  | DataGridSidePanelDefinition<TData>

export interface DataGridSidePanelProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** The panels in button order; `["columns", "filters"]` by default, and `"views"` with `getViews` or `setViews`. */
  panels?: DataGridSidePanelItem<TData>[]
  /** The open panel's id (`null` = closed), to control it. */
  openPanel?: string | null
  defaultOpenPanel?: string | null
  onOpenPanelChange?: (panel: string | null) => void
}

/** What each UI draws for the built-in panels. */
export type BuiltInSidePanels = Record<
  "columns" | "filters" | "pivot" | "views" | "properties",
  {
    icon: ReactNode
    content: (
      grid: DataGridInstance<RowData, unknown>,
      options: { hasPivotPanel: boolean }
    ) => ReactNode
  }
>

export const sidePanelSizes = {
  defaultWidth: "16rem",
  minWidth: "11rem",
  maxWidth: "75%",
}

const defaultPanels = ["columns", "filters"] as const
const defaultPanelsWithViews = [...defaultPanels, "views"] as const

function resolvePanel<TData extends RowData>(
  item: DataGridSidePanelItem<TData>,
  builtIns: BuiltInSidePanels,
  hasPivotPanel: boolean,
  grid: DataGridInstance<RowData, unknown>
): DataGridSidePanelDefinition<TData> {
  if (typeof item !== "string") return item
  const text = grid.getText()
  const labels = {
    columns: text.sidePanelColumns,
    filters: text.sidePanelFilters,
    pivot: text.sidePanelPivot,
    views: text.sidePanelViews,
    properties: text.sidePanelProperties,
  }
  const { icon, content } = builtIns[item]
  return {
    id: item,
    label: labels[item],
    icon,
    content: content(grid, { hasPivotPanel }),
  }
}

/** The side panel's buttons, and the panel that is open. */
export function useSidePanel<TData extends RowData>(
  {
    grid: gridProp,
    panels: panelsProp,
    openPanel,
    defaultOpenPanel = null,
    onOpenPanelChange,
    onKeyDown,
  }: Pick<
    DataGridSidePanelProps<TData>,
    | "grid"
    | "panels"
    | "openPanel"
    | "defaultOpenPanel"
    | "onOpenPanelChange"
    | "onKeyDown"
  >,
  builtIns: BuiltInSidePanels
) {
  const grid = useGridProp(gridProp, "DataGridSidePanel")
  const { getViews, setViews } = grid.options
  const panels =
    panelsProp ??
    ((getViews || setViews
      ? defaultPanelsWithViews
      : defaultPanels) as unknown as DataGridSidePanelItem<TData>[])
  const text = grid.getText()
  const id = useId()
  const buttonId = (panelId: string) => `${id}-${panelId}-button`
  const [uncontrolled, setUncontrolled] = useState(defaultOpenPanel)
  const open = openPanel === undefined ? uncontrolled : openPanel
  const definitions = panels.map((item) =>
    resolvePanel(item, builtIns, panels.includes("pivot"), grid)
  )
  const active = definitions.find((panel) => panel.id === open)

  const resizable = useContext(ResizableAsideContext)
  const [width, setWidth] = useState<number | string>(
    sidePanelSizes.defaultWidth
  )

  const setOpen = (next: string | null) => {
    if (openPanel === undefined) setUncontrolled(next)
    onOpenPanelChange?.(next)
  }
  const close = () => {
    if (!active) return
    document.getElementById(buttonId(active.id))?.focus()
    setOpen(null)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.key !== "Escape" || event.defaultPrevented || !active) return
    event.preventDefault()
    close()
  }

  // opened from the keyboard: focus goes into the panel, and Tab stays there until Escape
  const panelToEnter = useRef<string | null>(null)
  const keepsTab = useRef(false)
  const activeId = active?.id
  useEffect(() => {
    keepsTab.current = false
    if (!activeId || panelToEnter.current !== activeId) return
    const section = document.getElementById(`${id}-panel`)
    if (!section) return
    // true when done: entered, or the user went elsewhere meanwhile
    const enter = () => {
      if (document.activeElement?.id === `${id}-${activeId}-button`) {
        const first = getTabbables(section)[0]
        if (!first) return false
        first.focus()
        keepsTab.current = true
      }
      panelToEnter.current = null
      return true
    }
    if (enter()) return
    // the panel's controls may load later
    const observer = new MutationObserver(() => {
      if (enter()) observer.disconnect()
    })
    observer.observe(section, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [activeId, id])

  const handleSectionKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const section = event.currentTarget
    const target = event.target as Element
    if (event.key !== "Tab" || event.defaultPrevented) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    // popups of the panel bubble here through the React tree
    if (!keepsTab.current || !section.contains(target)) return
    if (wrapTab(section, target, event.shiftKey)) event.preventDefault()
  }

  // coming in from the Grid or the buttons, Tab passes through
  const handleSectionFocus = (event: FocusEvent<HTMLElement>) => {
    const from = event.relatedTarget
    if (!from || event.currentTarget.contains(from)) return
    const beside =
      event.currentTarget.closest('[data-slot="data-grid-main"]') ??
      event.currentTarget.parentElement
    if (beside?.contains(from)) keepsTab.current = false
  }

  // the strip is one tab stop, and the arrow keys move along it
  const helpId = `${id}-help`
  const canHelp = grid.getCanOpenHelp()
  const [lastFocused, setLastFocused] = useState<string>()
  const stripIds = definitions.map((panel) => buttonId(panel.id))
  if (canHelp) stripIds.push(helpId)
  const tabStop =
    lastFocused && stripIds.includes(lastFocused)
      ? lastFocused
      : active
        ? buttonId(active.id)
        : stripIds[0]
  const tabIndexOf = (button: string) => (button === tabStop ? 0 : -1)

  const handleStripKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const rtl = grid.getDirection() === "rtl"
    const last = stripIds.length - 1
    const index = stripIds.indexOf((event.target as HTMLElement).id)
    if (index < 0) return
    const next = index === last ? 0 : index + 1
    const previous = index === 0 ? last : index - 1
    const targets: Record<string, number> = {
      ArrowDown: next,
      ArrowUp: previous,
      ArrowRight: rtl ? previous : next,
      ArrowLeft: rtl ? next : previous,
      Home: 0,
      End: last,
    }
    const target = stripIds[targets[event.key] ?? -1]
    if (!target) return
    event.preventDefault()
    document.getElementById(target)?.focus()
  }

  return {
    stripProps: {
      role: "toolbar",
      "aria-label": text.sidePanel,
      "aria-orientation": "vertical",
      onKeyDown: handleStripKeyDown,
      onFocus: (event: FocusEvent<HTMLDivElement>) =>
        setLastFocused(event.target.id),
    } as const,
    resizeLabel: text.sidePanelResize,
    dir: grid.getDirection(),
    resizable,
    width,
    setWidth,
    onKeyDown: handleKeyDown,
    active: active && {
      label: active.label,
      sectionProps: {
        id: `${id}-panel`,
        "aria-labelledby": buttonId(active.id),
        "data-slot": "data-grid-side-panel-content",
        "data-panel": active.id,
        dir: grid.getDirection(),
        onKeyDown: handleSectionKeyDown,
        onFocus: handleSectionFocus,
      },
      content:
        typeof active.content === "function"
          ? active.content({
              grid: grid as unknown as DataGridInstance<TData, unknown>,
              close,
            })
          : active.content,
    },
    /** Opens Help, at the end of the strip; undefined when the Grid has none. */
    helpButtonProps: canHelp
      ? ({
          id: helpId,
          tabIndex: tabIndexOf(helpId),
          type: "button",
          "aria-label": text.help,
          "aria-haspopup": "dialog",
          title: text.help,
          "data-slot": "data-grid-help-button",
          onClick: () => grid.openHelp(),
        } as const)
      : undefined,
    buttons: definitions.map((panel) => ({
      key: panel.id,
      icon: panel.icon,
      label: panel.label,
      buttonProps: {
        id: buttonId(panel.id),
        tabIndex: tabIndexOf(buttonId(panel.id)),
        type: "button",
        "aria-expanded": panel === active,
        "aria-controls": panel === active ? `${id}-panel` : undefined,
        "data-slot": "data-grid-side-panel-button",
        onClick: (event: MouseEvent) => {
          const opens = panel !== active
          // a click from the keyboard has no count
          panelToEnter.current = opens && event.detail === 0 ? panel.id : null
          setOpen(opens ? panel.id : null)
        },
      } as const,
    })),
  }
}

/** Sizes of the panel's resizable area; it starts at `width` and reports resizes, so the next opening can start there. */
export function useResizablePanel(
  width: number | string,
  onWidthChange: (width: number) => void
) {
  const [defaultSize] = useState(width)
  return {
    groupResizeBehavior: "preserve-pixel-size",
    defaultSize,
    minSize: sidePanelSizes.minWidth,
    maxSize: sidePanelSizes.maxWidth,
    onResize: ({ inPixels }: { inPixels: number }) => {
      if (inPixels > 0) onWidthChange(inPixels)
    },
  } as const
}
