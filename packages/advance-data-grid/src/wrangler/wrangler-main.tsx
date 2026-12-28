"use client"

import {
  BracesIcon,
  ChartColumnIcon,
  Columns3Icon,
  CopyPlusIcon,
  DownloadIcon,
  ListFilterIcon,
  PanelLeftIcon,
  RedoIcon,
  Rows3Icon,
  Settings2Icon,
  Table2Icon,
  TableRowsSplitIcon,
  UndoIcon,
  XIcon,
} from "lucide-react"
import { useRef, type ReactNode } from "react"

import { DataGridQuickSearch } from "@/components/data-grid/data-grid-quick-search"
import { createRowSelectionColumn } from "@/components/data-grid/data-grid-row-selection"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { GridContext, type AnyDataGrid } from "@/shared/data-grid-context"
import type { WranglerDiffRow } from "@/shared/wrangler/diff"
import {
  useWranglerGrid,
  useWranglerSelection,
} from "@/shared/wrangler/use-wrangler-grid"
import {
  useViewStatus,
  useViewTabs,
  useViewSwitches,
  useWranglerExports,
  useWranglerJson,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { useKeptFocus, useWrangler } from "@/shared/wrangler/wrangler-context"
import { renderContent, WranglerGrid } from "@/wrangler/wrangler-grid"

const checkboxColumn = createRowSelectionColumn<WranglerDiffRow>()

function ViewStatus() {
  const { text } = useWrangler()
  const { title, changes, backToLatest } = useViewStatus()
  return (
    <>
      <p role="status" className="min-w-0 truncate text-sm">
        {title}
        {changes ? (
          <span className="text-muted-foreground">
            {" · "}
            {changes}
          </span>
        ) : null}
      </p>
      {backToLatest ? (
        <Button variant="outline" size="xs" onClick={backToLatest}>
          {text.backToLatest}
        </Button>
      ) : null}
    </>
  )
}

function ViewMenu() {
  const { text } = useWrangler()
  const switches = useViewSwitches()
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="sm" />}>
        <Settings2Icon aria-hidden="true" />
        {text.view}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={text.view}
        className="w-72 gap-3 p-3"
      >
        {switches.map(({ part, label, checked, toggle }) => (
          <Label key={part} className="justify-between gap-4 font-normal">
            {label}
            <Switch checked={checked} onCheckedChange={toggle} />
          </Label>
        ))}
      </PopoverContent>
    </Popover>
  )
}

function ExportMenu(props: Pick<DataWranglerProps, "fileName" | "excel">) {
  const { text } = useWrangler()
  const formats = useWranglerExports(props)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
        <DownloadIcon aria-hidden="true" />
        {text.export}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {formats.map(({ label, run }) => (
          <DropdownMenuItem key={label} onClick={run}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function JsonView() {
  const { json, View, label, note, copy, copyLabel } = useWranglerJson()
  return (
    <section aria-label={label} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
        <span>{note}</span>
        <Button variant="ghost" size="xs" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
      </div>
      {View ? (
        <div dir="ltr" className="flex min-h-0 flex-1 flex-col">
          <View value={json} label={label} />
        </div>
      ) : (
        <pre
          // scrolls, so the keyboard must reach it
          tabIndex={0}
          dir="ltr"
          className="min-h-0 flex-1 overflow-auto p-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          {json}
        </pre>
      )}
    </section>
  )
}

const actionIcons = {
  removeRows: Rows3Icon,
  removeColumns: Columns3Icon,
  extract: CopyPlusIcon,
  transpose: TableRowsSplitIcon,
}

function SelectionBar({
  selection,
}: {
  selection: NonNullable<ReturnType<typeof useWranglerSelection>["selection"]>
}) {
  const { label, title, actions, clear, clearLabel } = selection
  const divider = (
    <span aria-hidden className="mx-1 h-5 w-px flex-none bg-border" />
  )
  return (
    <div className="@container/selection pointer-events-none absolute inset-x-2 bottom-4 z-20 flex justify-center">
      <section
        aria-label={label}
        data-slot="data-wrangler-selection"
        className="pointer-events-auto flex max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-border bg-popover p-1 text-sm whitespace-nowrap text-popover-foreground shadow-lg"
      >
        <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium tabular-nums">
          {title}
        </span>
        {divider}
        {actions.map(
          ({ id, label: name, shortLabel, title: tip, disabled, run }) => {
            const Icon = actionIcons[id]
            return (
              <Button
                key={id}
                variant="ghost"
                size="sm"
                aria-label={name}
                title={tip}
                disabled={disabled}
                onClick={run}
                className={cn(
                  (id === "removeRows" || id === "removeColumns") &&
                    "text-destructive hover:bg-destructive/10 hover:text-destructive"
                )}
              >
                <Icon aria-hidden="true" />
                <span
                  className={cn(
                    "hidden",
                    actions.length > 3
                      ? "@3xl/selection:inline"
                      : "@lg/selection:inline"
                  )}
                >
                  {shortLabel}
                </span>
              </Button>
            )
          }
        )}
        {divider}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={clearLabel}
          title={clearLabel}
          onClick={clear}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </section>
    </div>
  )
}

/** The toolbars and the grid of one sheet or opened level. */
export function WranglerMain({
  label,
  actions,
  path,
  ...files
}: {
  label: string
  actions?: ReactNode
  /** The breadcrumb of an opened level. */
  path?: ReactNode
} & Pick<DataWranglerProps, "fileName" | "excel">) {
  const { wrangler, text, layout, readOnly, look } = useWrangler()
  const { tab, select, showsGrid, getTabProps, panelProps } = useViewTabs()
  const model = useWranglerGrid(renderContent, checkboxColumn)
  const { grid, filters } = model
  const { filter, selection, removeOnKey } = useWranglerSelection(grid)
  const homeRef = useRef<HTMLDivElement>(null)
  useKeptFocus(() =>
    homeRef.current?.parentElement?.querySelector<HTMLElement>(
      "[role=grid], pre"
    )
  )
  return (
    <GridContext.Provider value={grid as unknown as AnyDataGrid}>
      <div
        ref={homeRef}
        data-slot="data-grid-toolbar"
        className="flex flex-none flex-wrap items-center gap-2 border-b border-border px-2 py-1.5"
      >
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={readOnly ? text.summary : text.panel}
          aria-expanded={layout.showPanel}
          disabled={wrangler.draft !== undefined || look.loading}
          onClick={() => layout.toggle("panel")}
        >
          <PanelLeftIcon aria-hidden="true" className="rtl:rotate-180" />
        </Button>
        {showsGrid ? (
          <>
            <DataGridQuickSearch className="w-auto max-w-56 min-w-0 flex-[1_1_8rem] [&_input]:h-7" />
            <Button
              variant={filters.open ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={filters.open}
              onClick={filters.toggle}
            >
              <ListFilterIcon aria-hidden="true" />
              {filters.label}
            </Button>
          </>
        ) : null}
        {showsGrid && filter ? (
          <span className="flex items-center text-xs whitespace-nowrap text-muted-foreground">
            <span aria-live="polite">{filter.label}</span>
            {filter.extract ? (
              <Button
                variant="ghost"
                size="icon-sm"
                title={text.extract}
                aria-label={text.extract}
                onClick={filter.extract}
              >
                <CopyPlusIcon aria-hidden="true" />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon-sm"
              title={text.clearFilters}
              aria-label={text.clearFilters}
              onClick={filter.clear}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </span>
        ) : null}
        <div className="ms-auto flex flex-wrap items-center gap-1">
          <Button
            variant={layout.showAnalysis ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={layout.showAnalysis}
            onClick={layout.toggleAnalysis}
          >
            <ChartColumnIcon aria-hidden="true" />
            {text.analysis}
          </Button>
          {actions}
        </div>
      </div>
      <div className="flex flex-none flex-wrap items-center gap-2 border-b border-border px-2 py-1">
        <Tabs value={tab} onValueChange={select}>
          <TabsList aria-label={text.view}>
            <TabsTrigger {...getTabProps("grid")}>
              <Table2Icon aria-hidden="true" />
              {text.gridTab}
            </TabsTrigger>
            <TabsTrigger {...getTabProps("json")}>
              <BracesIcon aria-hidden="true" />
              {text.json}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <ViewStatus />
        <div className="ms-auto flex flex-wrap items-center gap-1">
          {readOnly ? null : (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={text.undo}
                aria-keyshortcuts="Control+Z Meta+Z"
                disabled={!wrangler.canUndo}
                onClick={wrangler.undo}
              >
                <UndoIcon aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={text.redo}
                aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y Meta+Y"
                disabled={!wrangler.canRedo}
                onClick={wrangler.redo}
              >
                <RedoIcon aria-hidden="true" />
              </Button>
            </>
          )}
          <ViewMenu />
          <ExportMenu {...files} />
        </div>
      </div>
      {path}
      <div {...panelProps} className="relative flex min-h-0 flex-1 flex-col">
        {!wrangler.view.columns.length &&
        // rows without any field are still JSON
        (showsGrid || !wrangler.view.rows.length) ? (
          <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
            {look.loading ? text.loadingData : (look.emptyState ?? text.noData)}
          </div>
        ) : showsGrid ? (
          <>
            <WranglerGrid label={label} model={model} onKeyDown={removeOnKey} />
            {selection ? <SelectionBar selection={selection} /> : null}
          </>
        ) : (
          <JsonView />
        )}
      </div>
    </GridContext.Provider>
  )
}
