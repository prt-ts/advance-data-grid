"use client"

import { XIcon } from "lucide-react"

import { DataGridFrame } from "@/components/data-grid/data-grid-frame"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  useSheetTabs,
  useWranglerCode,
  useWranglerWorkspace,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"
import { WranglerContext } from "@/shared/wrangler/wrangler-context"
import { WranglerAnalysis } from "@/wrangler/wrangler-analysis"
import { WranglerMain } from "@/wrangler/wrangler-main"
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
  const { label, active, select, tabs, getName, getRemove } = useSheetTabs()
  if (!tabs.length) return null
  return (
    <Tabs
      value={active}
      onValueChange={(value) => select(String(value))}
      className="flex-none overflow-x-auto border-t border-border bg-muted/50 px-2 py-1"
    >
      <TabsList aria-label={label}>
        {tabs.map((sheet) => {
          const removal = getRemove(sheet)
          return (
            <span key={sheet.id} role="presentation" className="flex">
              <TabsTrigger value={sheet.id}>{getName(sheet)}</TabsTrigger>
              {removal ? (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="self-center"
                  aria-label={removal.label}
                  onClick={removal.remove}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              ) : null}
            </span>
          )
        })}
      </TabsList>
    </Tabs>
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
  return (
    <WranglerContext.Provider value={context}>
      <DataGridFrame
        data-slot="data-wrangler"
        className={cn("@container min-h-96", className)}
        style={style}
      >
        <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
          {layout.showPanel ? <WranglerPanel /> : null}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <WranglerMain
              // each sheet has its own search, filters and selection
              key={wrangler.activeSheetId}
              label={ariaLabel}
              actions={actions?.(wrangler)}
              fileName={fileName}
              excel={excel}
            />
            {layout.parts.code ? <CodePanel /> : null}
            <SheetTabs />
          </div>
          {layout.showAnalysis ? <WranglerAnalysis /> : null}
        </div>
      </DataGridFrame>
    </WranglerContext.Provider>
  )
}
