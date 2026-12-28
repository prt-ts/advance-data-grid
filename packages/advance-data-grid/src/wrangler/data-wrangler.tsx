"use client"

import { Trash2Icon } from "lucide-react"

import { DataGridFrame } from "@/components/data-grid/data-grid-frame"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { inert } from "@/lib/inert"
import { cn } from "@/lib/utils"
import {
  NestedContext,
  openNestedOnEnter,
  useWranglerNested,
} from "@/shared/wrangler/use-wrangler-nested"
import {
  getSheetPanelProps,
  undoStepOnKey,
  useSheetTabs,
  useWranglerCode,
  useWranglerWorkspace,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { trackFocus, WranglerContext } from "@/shared/wrangler/wrangler-context"
import { WranglerAnalysis } from "@/wrangler/wrangler-analysis"
import { WranglerMain } from "@/wrangler/wrangler-main"
import { WranglerNested } from "@/wrangler/wrangler-nested"
import { WranglerPanel } from "@/wrangler/wrangler-panel"

export type { DataWranglerProps } from "@/shared/wrangler/use-wrangler-workspace"

function CodePanel() {
  const { code, label, copy, copyLabel } = useWranglerCode()
  return (
    <section
      aria-label={label}
      data-slot="data-wrangler-code"
      className="flex max-h-56 flex-none flex-col border-t border-border"
    >
      <div className="flex items-center justify-between gap-2 bg-muted/50 px-3 py-1">
        <h2 className="text-sm font-medium">{label}</h2>
        <Button variant="ghost" size="xs" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
      </div>
      <pre
        // scrolls, so the keyboard must reach it
        tabIndex={0}
        dir="ltr"
        className="min-h-0 flex-1 overflow-auto p-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <code>{code}</code>
      </pre>
    </section>
  )
}

function SheetTabs() {
  const { label, active, select, tabs, removal } = useSheetTabs()
  if (!tabs.length) return null
  return (
    <div className="flex flex-none items-center gap-1 overflow-x-auto border-t border-border bg-muted/50 px-2 py-1">
      <Tabs value={active} onValueChange={(value) => select(String(value))}>
        <TabsList aria-label={label}>
          {tabs.map(({ name, props }) => (
            <TabsTrigger key={props.id} {...props}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {removal ? (
        <Button
          variant="ghost"
          size="icon-xs"
          title={removal.label}
          aria-label={removal.label}
          onClick={removal.remove}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  )
}

/**
 * Explores and cleans tabular data, step by step: a summary of the data, an analysis of each column,
 * operations with a preview of what they change, steps that can be edited, and pandas code that does the same.
 */
export function DataWrangler({
  "aria-label": ariaLabel,
  className,
  style,
  actions,
  fileName,
  excel,
  ...options
}: DataWranglerProps) {
  const context = useWranglerWorkspace(options)
  const { wrangler, layout } = context
  const nested = useWranglerNested(wrangler.viewedTable)
  const covered = nested.levels.length > 0
  return (
    <WranglerContext.Provider value={context}>
      <DataGridFrame
        data-slot="data-wrangler"
        onFocusCapture={trackFocus(context)}
        onKeyDownCapture={openNestedOnEnter}
        className={cn("@container min-h-96", className)}
        style={style}
      >
        <NestedContext.Provider value={nested.open}>
          <div
            // stays as it is under an opened value
            inert={covered ? inert : undefined}
            onKeyDown={undoStepOnKey(context)}
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-y-auto @3xl:flex-row @3xl:overflow-visible",
              covered && "invisible"
            )}
          >
            {layout.showPanel ? <WranglerPanel /> : null}
            <div className="flex min-h-88 min-w-0 flex-1 flex-col @3xl:min-h-0">
              <div
                {...getSheetPanelProps(context)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <WranglerMain
                  // each sheet has its own search, filters and selection
                  key={wrangler.activeSheetId}
                  label={ariaLabel}
                  actions={actions?.(wrangler)}
                  fileName={fileName}
                  excel={excel}
                />
                {layout.parts.code ? <CodePanel /> : null}
              </div>
              <SheetTabs />
            </div>
            {layout.showAnalysis ? <WranglerAnalysis /> : null}
          </div>
          {covered ? <WranglerNested nested={nested} /> : null}
        </NestedContext.Provider>
      </DataGridFrame>
    </WranglerContext.Provider>
  )
}
