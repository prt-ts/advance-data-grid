"use client"

import type { RowData } from "@tanstack/react-table"
import { Columns3Icon, ListFilterIcon, Table2Icon } from "lucide-react"
import {
  useContext,
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import { DataGridColumnsPanel } from "@/components/data-grid/data-grid-columns-panel"
import {
  GridContext,
  ResizableAsideContext,
} from "@/components/data-grid/data-grid-context"
import { DataGridFiltersPanel } from "@/components/data-grid/data-grid-filters-panel"
import { DataGridPivotPanel } from "@/components/data-grid/data-grid-pivot-panel"
import { ResizableHandle, ResizablePanel } from "@/components/ui/resizable"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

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

const defaultWidth = "16rem"
const minWidth = "11rem"
const maxWidth = "75%"

const defaultPanels = ["columns", "filters"] as const

function resolvePanel<TData extends RowData>(
  item: DataGridSidePanelItem<TData>,
  hasPivotPanel: boolean,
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
        content: <DataGridColumnsPanel grid={grid} grouping={!hasPivotPanel} />,
      }
    : {
        id: "filters",
        label: text.sidePanelFilters,
        icon: <ListFilterIcon />,
        content: <DataGridFiltersPanel grid={grid} />,
      }
}

/** Panels beside the Grid (columns, filters and your own), opened from a strip of buttons. */
export const DataGridSidePanel = forwardRef(function DataGridSidePanel<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  panels = defaultPanels as unknown as DataGridSidePanelItem<TData>[],
  openPanel,
  defaultOpenPanel = null,
  onOpenPanelChange,
  className,
  onKeyDown,
  ...props
}: DataGridSidePanelProps<TData>) {
  const contextGrid = useContext(GridContext)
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
  const definitions = panels.map((item) =>
    resolvePanel(item, panels.includes("pivot"), grid)
  )
  const active = definitions.find((panel) => panel.id === open)

  const resizable = useContext(ResizableAsideContext)
  const [width, setWidth] = useState<number | string>(defaultWidth)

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

  const content = active ? (
    <section
      id={`${id}-panel`}
      aria-labelledby={buttonId(active.id)}
      data-slot="data-grid-side-panel-content"
      data-panel={active.id}
      dir={grid.getDirection()}
      // takes the Grid's height instead of adding to it
      className={cn(
        "flex h-0 min-h-full flex-col overflow-y-auto bg-background text-sm text-foreground",
        resizable ? "min-w-0 flex-1" : "w-64 border-e border-border"
      )}
    >
      <h2 className="sr-only">{active.label}</h2>
      {typeof active.content === "function"
        ? active.content({ grid, close })
        : active.content}
    </section>
  ) : null

  return (
    <>
      {resizable && content ? (
        <>
          <ResizableHandle aria-label={text.sidePanelResize} />
          <ResizableContent
            width={width}
            onWidthChange={setWidth}
            onKeyDown={handleKeyDown}
          >
            {content}
          </ResizableContent>
        </>
      ) : null}
      <div
        data-slot="data-grid-side-panel"
        dir={grid.getDirection()}
        className={cn(
          "flex flex-none flex-row-reverse border-s border-border bg-background text-sm text-foreground",
          className
        )}
        onKeyDown={handleKeyDown}
        {...props}
      >
        <div
          role="toolbar"
          aria-label={text.sidePanel}
          aria-orientation="vertical"
          className="flex w-9 flex-none flex-col bg-muted/50"
        >
          {definitions.map((panel) => (
            <button
              key={panel.id}
              id={buttonId(panel.id)}
              type="button"
              aria-expanded={panel === active}
              aria-controls={panel === active ? `${id}-panel` : undefined}
              data-slot="data-grid-side-panel-button"
              className="flex cursor-pointer items-center gap-2 border-b border-border px-2 py-4 text-muted-foreground outline-none [writing-mode:vertical-rl] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-expanded:bg-background aria-expanded:text-foreground [&_svg]:size-4"
              onClick={() => setOpen(panel === active ? null : panel.id)}
            >
              {panel.icon}
              {panel.label}
            </button>
          ))}
        </div>
        {resizable ? null : content}
      </div>
    </>
  )
})

/** Mounted while a panel is open; starts at `width` and reports resizes, so the next opening can start there. */
function ResizableContent({
  width,
  onWidthChange,
  onKeyDown,
  children,
}: {
  width: number | string
  onWidthChange: (width: number) => void
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void
  children: ReactNode
}) {
  const [defaultSize] = useState(width)
  return (
    <ResizablePanel
      className="flex"
      groupResizeBehavior="preserve-pixel-size"
      defaultSize={defaultSize}
      minSize={minWidth}
      maxSize={maxWidth}
      onKeyDown={onKeyDown}
      onResize={({ inPixels }) => {
        if (inPixels > 0) onWidthChange(inPixels)
      }}
    >
      {children}
    </ResizablePanel>
  )
}
