"use client"

import type { RowData } from "@tanstack/react-table"
import {
  BookmarkIcon,
  CircleHelpIcon,
  Columns3Icon,
  ListFilterIcon,
  Settings2Icon,
  Table2Icon,
} from "lucide-react"
import type { KeyboardEvent, ReactNode } from "react"

import { DataGridColumnsPanel } from "@/components/data-grid/data-grid-columns-panel"
import { DataGridFiltersPanel } from "@/components/data-grid/data-grid-filters-panel"
import { DataGridSideHelp } from "@/components/data-grid/data-grid-help"
import { DataGridPivotPanel } from "@/components/data-grid/data-grid-pivot-panel"
import { DataGridPropertiesPanel } from "@/components/data-grid/data-grid-properties-panel"
import { DataGridViewsPanel } from "@/components/data-grid/data-grid-views-panel"
import {
  useResizablePanel,
  useSidePanel,
  type BuiltInSidePanels,
  type DataGridSidePanelProps,
} from "@/shared/use-side-panel"
import { ResizableHandle, ResizablePanel } from "@/components/ui/resizable"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type {
  DataGridSidePanelContext,
  DataGridSidePanelDefinition,
  DataGridSidePanelItem,
  DataGridSidePanelProps,
} from "@/shared/use-side-panel"

const builtInPanels: BuiltInSidePanels = {
  columns: {
    icon: <Columns3Icon />,
    content: (grid, { hasPivotPanel }) => (
      <DataGridColumnsPanel grid={grid} grouping={!hasPivotPanel} />
    ),
  },
  filters: {
    icon: <ListFilterIcon />,
    content: (grid) => <DataGridFiltersPanel grid={grid} />,
  },
  pivot: {
    icon: <Table2Icon />,
    content: (grid) => <DataGridPivotPanel grid={grid} />,
  },
  views: {
    icon: <BookmarkIcon />,
    content: (grid) => <DataGridViewsPanel grid={grid} />,
  },
  properties: {
    icon: <Settings2Icon />,
    content: (grid) => <DataGridPropertiesPanel grid={grid} />,
  },
  help: (props) => <DataGridSideHelp {...props} />,
}

/** Panels beside the Grid (columns, filters and your own), opened from a strip of buttons. */
export const DataGridSidePanel = forwardRef(function DataGridSidePanel<
  TData extends RowData = RowData,
>({
  grid,
  panels,
  openPanel,
  defaultOpenPanel,
  onOpenPanelChange,
  className,
  onKeyDown,
  ...props
}: DataGridSidePanelProps<TData>) {
  const side = useSidePanel(
    {
      grid,
      panels,
      openPanel,
      defaultOpenPanel,
      onOpenPanelChange,
      onKeyDown,
    },
    builtInPanels
  )
  const { active, resizable } = side

  const content = active ? (
    <section
      {...active.sectionProps}
      // takes the Grid's height instead of adding to it
      className={cn(
        "flex h-0 min-h-full flex-col overflow-y-auto bg-background text-sm text-foreground",
        resizable
          ? "min-w-0 flex-1"
          : cn("border-e border-border", side.showsHelp ? "w-88" : "w-64")
      )}
    >
      <h2 className="sr-only">{active.label}</h2>
      {active.content}
    </section>
  ) : null

  return (
    <>
      {resizable && content ? (
        <>
          <ResizableHandle aria-label={side.resizeLabel} />
          <ResizableContent
            key={side.sizeKey}
            width={side.width}
            onWidthChange={side.setWidth}
            onKeyDown={side.onKeyDown}
          >
            {content}
          </ResizableContent>
        </>
      ) : null}
      <div
        data-slot="data-grid-side-panel"
        dir={side.dir}
        className={cn(
          "flex flex-none flex-row-reverse border-s border-border bg-background text-sm text-foreground",
          className
        )}
        onKeyDown={side.onKeyDown}
        {...props}
      >
        <div
          {...side.stripProps}
          className="flex w-9 flex-none flex-col bg-muted/50"
        >
          {side.buttons.map(({ key, icon, label, buttonProps }) => (
            <button
              key={key}
              {...buttonProps}
              className="flex cursor-pointer items-center gap-2 border-b border-border px-2 py-4 text-muted-foreground outline-none [writing-mode:vertical-rl] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-expanded:bg-background aria-expanded:text-foreground [&_svg]:size-4"
            >
              {icon}
              {label}
            </button>
          ))}
          {side.helpButtonProps ? (
            <button
              {...side.helpButtonProps}
              className="mt-auto flex h-9 flex-none cursor-pointer items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-expanded:bg-background aria-expanded:text-foreground"
            >
              <CircleHelpIcon aria-hidden className="size-5" />
            </button>
          ) : null}
        </div>
        {resizable ? null : content}
      </div>
    </>
  )
})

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
  return (
    <ResizablePanel
      className="flex"
      onKeyDown={onKeyDown}
      {...useResizablePanel(width, onWidthChange)}
    >
      {children}
    </ResizablePanel>
  )
}
