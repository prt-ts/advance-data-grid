"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import { ResizableAsideContext } from "@/shared/data-grid-context"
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

  return {
    label: text.sidePanel,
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
    helpButtonProps: grid.getCanOpenHelp()
      ? ({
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
        type: "button",
        "aria-expanded": panel === active,
        "aria-controls": panel === active ? `${id}-panel` : undefined,
        "data-slot": "data-grid-side-panel-button",
        onClick: () => setOpen(panel === active ? null : panel.id),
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
