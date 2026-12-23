"use client"

import type { RowData } from "@tanstack/react-table"
import { Columns3Icon, ListFilterIcon, Table2Icon, XIcon } from "lucide-react"
import {
  use,
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import { DataGridColumnsPanel } from "@/components/data-grid/data-grid-columns-panel"
import { GridContext } from "@/components/data-grid/data-grid-context"
import { DataGridFiltersPanel } from "@/components/data-grid/data-grid-filters-panel"
import { DataGridPivotPanel } from "@/components/data-grid/data-grid-pivot-panel"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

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

/** The built-in panels by name ("pivot" is not in the defaults), or a custom panel. */
export type DataGridSidePanelItem<TData extends RowData = RowData> =
  "columns" | "filters" | "pivot" | DataGridSidePanelDefinition<TData>

export interface DataGridSidePanelProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** The panels in button order; `["columns", "filters"]` by default. */
  panels?: DataGridSidePanelItem<TData>[]
  /** The open panel's id (`null` = closed), to control it. */
  openPanel?: string | null
  defaultOpenPanel?: string | null
  onOpenPanelChange?: (panel: string | null) => void
}

const defaultPanels = ["columns", "filters"] as const

function resolvePanel<TData extends RowData>(
  item: DataGridSidePanelItem<TData>,
  grid: DataGridInstance<TData, unknown>
): DataGridSidePanelDefinition<TData> {
  if (typeof item !== "string") return item
  const text = grid.getText()
  if (item === "pivot") {
    return {
      id: "pivot",
      label: text.sidePanelPivot,
      icon: <Table2Icon />,
      content: <DataGridPivotPanel grid={grid} />,
    }
  }
  return item === "columns"
    ? {
        id: "columns",
        label: text.sidePanelColumns,
        icon: <Columns3Icon />,
        content: <DataGridColumnsPanel grid={grid} />,
      }
    : {
        id: "filters",
        label: text.sidePanelFilters,
        icon: <ListFilterIcon />,
        content: <DataGridFiltersPanel grid={grid} />,
      }
}

/** Panels beside the Grid (columns, filters and your own), opened from a strip of buttons. */
export function DataGridSidePanel<TData extends RowData = RowData>({
  grid: gridProp,
  panels = defaultPanels as unknown as DataGridSidePanelItem<TData>[],
  openPanel,
  defaultOpenPanel = null,
  onOpenPanelChange,
  className,
  onKeyDown,
  ...props
}: DataGridSidePanelProps<TData>) {
  const contextGrid = use(GridContext)
  const grid = (gridProp ?? contextGrid) as DataGridInstance<
    TData,
    unknown
  > | null
  if (!grid) {
    throw new Error(
      "DataGridSidePanel needs a grid prop outside <DataGridRoot>."
    )
  }
  const text = grid.getText()
  const id = useId()
  const buttonId = (panelId: string) => `${id}-${panelId}-button`
  const [uncontrolled, setUncontrolled] = useState(defaultOpenPanel)
  const open = openPanel === undefined ? uncontrolled : openPanel
  const definitions = panels.map((item) => resolvePanel(item, grid))
  const active = definitions.find((panel) => panel.id === open)

  const setOpen = (next: string | null) => {
    if (openPanel === undefined) setUncontrolled(next)
    onOpenPanelChange?.(next)
  }
  const close = () => {
    if (!active) return
    document.getElementById(buttonId(active.id))?.focus()
    setOpen(null)
  }

  return (
    <div
      data-slot="data-grid-side-panel"
      dir={grid.getDirection()}
      className={cn("flex flex-row-reverse gap-2 text-sm", className)}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event)
        if (event.key !== "Escape" || event.defaultPrevented || !active) return
        event.preventDefault()
        close()
      }}
      {...props}
    >
      <div
        role="toolbar"
        aria-label={text.sidePanel}
        aria-orientation="vertical"
        className="flex flex-col gap-1"
      >
        {definitions.map((panel) => (
          <Button
            key={panel.id}
            id={buttonId(panel.id)}
            variant="ghost"
            size="icon"
            aria-label={panel.label}
            aria-expanded={panel === active}
            aria-controls={panel === active ? `${id}-panel` : undefined}
            data-slot="data-grid-side-panel-button"
            onClick={() => setOpen(panel === active ? null : panel.id)}
          >
            {panel.icon ?? panel.label.slice(0, 1)}
          </Button>
        ))}
      </div>
      {active ? (
        <section
          id={`${id}-panel`}
          aria-labelledby={`${id}-title`}
          data-slot="data-grid-side-panel-content"
          data-panel={active.id}
          className="flex min-h-0 w-64 flex-col rounded-lg border border-border bg-background text-foreground"
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <h2 id={`${id}-title`} className="flex-1 font-medium">
              {active.label}
            </h2>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={text.closeSidePanel}
              onClick={close}
            >
              <XIcon />
            </Button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-auto">
            {typeof active.content === "function"
              ? active.content({ grid, close })
              : active.content}
          </div>
        </section>
      ) : null}
    </div>
  )
}
